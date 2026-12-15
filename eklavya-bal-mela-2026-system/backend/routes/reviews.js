const express = require('express');
const router = express.Router();
const { admin, db } = require('../firebase-admin');

const VALID_STALL_REGEX = /^STALL-0(0[1-9]|[1-6][0-9]|7[0-4])$/;

function normalizeStallId(val) {
  if (!val) return '';
  const cleaned = String(val).trim().toUpperCase();
  if (/^[1-9]$/.test(cleaned)) return `STALL-00${cleaned}`;
  if (/^[1-6][0-9]|7[0-4]$/.test(cleaned)) return `STALL-0${cleaned}`;
  if (/^0(0[1-9]|[1-6][0-9]|7[0-4])$/.test(cleaned)) return `STALL-${cleaned}`;
  return VALID_STALL_REGEX.test(cleaned) ? cleaned : '';
}

// POST /api/reviews - Submit official Bal Mela 2026 Review Form
router.post('/reviews', async (req, res) => {
  try {
    const {
      scannedStallId,
      fullName,
      mobileNumber,
      overallExperience,
      likedMost,
      stallNominations,
      suggestions
    } = req.body;

    // 1. Validate required fields matching official paper/Google Form spec
    const cleanName = String(fullName || '').trim();
    const cleanMobile = String(mobileNumber || '').replace(/\s+/g, '').trim();
    const expScore = Number(overallExperience);

    if (!cleanName || cleanName.length < 2) {
      return res.status(400).json({ success: false, message: 'Please enter your Full Name.' });
    }
    if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit Indian mobile number.' });
    }
    if (!Number.isInteger(expScore) || expScore < 1 || expScore > 10) {
      return res.status(400).json({ success: false, message: 'Please rate your experience of EPS Bal Mela 2026 out of 10 (1 to 10).' });
    }

    const cleanLikedMost = String(likedMost || '').trim();
    if (!cleanLikedMost) {
      return res.status(400).json({ success: false, message: 'Please share what you liked most @ Bal Mela.' });
    }

    // 2. Validate 8 parameter stall nominations (A through H)
    const paramKeys = [
      'cleanlinessHygiene',        // A) Cleanliness & Hygiene
      'decorationAmbience',        // B) Best Decoration & Ambience
      'serviceHospitality',        // C) Best Service & Hospitality
      'teamCoordination',          // D) Best Team Coordination
      'valueForMoney',             // E) Value for Money
      'bestMarketing',             // F) Best Marketing
      'disciplineEtiquettes',      // G) Best Stall for maintaining discipline and etiquettes
      'bestTasteTogether'          // H) Stall for Best Taste Together
    ];

    const normalizedNominations = {};
    for (const key of paramKeys) {
      const rawStall = stallNominations ? stallNominations[key] : '';
      const normId = normalizeStallId(rawStall);
      if (!normId) {
        return res.status(400).json({
          success: false,
          message: `Please select a valid Stall No (STALL-001 to STALL-074) for parameter: ${key}.`
        });
      }
      normalizedNominations[key] = normId;
    }

    // 3. Resolve stall names from Firestore database (never trust client-supplied names)
    const stallsSnap = await db.collection('stalls').get();
    const stallNameMap = {};
    stallsSnap.forEach(doc => {
      stallNameMap[doc.id] = doc.data().stallName || doc.id;
    });

    const nominationDetails = {};
    for (const key of paramKeys) {
      const sId = normalizedNominations[key];
      nominationDetails[key] = {
        stallId: sId,
        stallName: stallNameMap[sId] || sId
      };
    }

    const normScannedId = normalizeStallId(scannedStallId) || null;
    const scannedStallName = normScannedId ? (stallNameMap[normScannedId] || normScannedId) : null;

    const feedbackRef = db.collection('reviews').doc();
    const feedbackPayload = {
      feedbackId: feedbackRef.id,
      scannedStallId: normScannedId,
      scannedStallName: scannedStallName,
      fullName: cleanName,
      mobileNumber: cleanMobile,
      overallExperience: expScore,
      likedMost: cleanLikedMost,
      stallNominations: normalizedNominations,
      nominationDetails: nominationDetails,
      suggestions: String(suggestions || '').trim(),
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    };

    await feedbackRef.set(feedbackPayload);

    return res.status(201).json({
      success: true,
      feedbackId: feedbackRef.id,
      message: 'Thank you! Your feedback for Eklavya Public School Bal Mela 2026 has been recorded.'
    });
  } catch (error) {
    console.error('POST /api/reviews error:', error);
    return res.status(500).json({ success: false, message: 'Server error while saving review.' });
  }
});

module.exports = router;
