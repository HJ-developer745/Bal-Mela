const express = require('express');
const router = express.Router();
const XLSX = require('xlsx');
const { admin, db } = require('../firebase-admin');
const { verifyAdmin } = require('../middleware/auth');

const PARAM_LABELS = {
  cleanlinessHygiene: 'A) Cleanliness & Hygiene',
  decorationAmbience: 'B) Best Decoration & Ambience',
  serviceHospitality: 'C) Best Service & Hospitality',
  teamCoordination: 'D) Best Team Coordination',
  valueForMoney: 'E) Value for Money',
  bestMarketing: 'F) Best Marketing',
  disciplineEtiquettes: 'G) Best Stall for maintaining discipline and etiquettes',
  bestTasteTogether: 'H) Stall for Best Taste Together'
};

function computeAnalytics(stallsMap, reviews) {
  const totalStalls = 74;
  const stallsList = Object.values(stallsMap);
  const activeStalls = stallsList.filter(s => s.active !== false).length;
  const totalReviews = reviews.length;

  let expSum = 0;
  const expDistribution = { 1:0, 2:0, 3:0, 4:0, 5:0, 6:0, 7:0, 8:0, 9:0, 10:0 };
  let todayCount = 0;
  const todayStr = new Date().toISOString().slice(0, 10);

  // Per-stall vote tally across all 8 parameters + direct QR scans
  const stallStats = {};
  for (let i = 1; i <= 74; i++) {
    const id = `STALL-${String(i).padStart(3, '0')}`;
    const meta = stallsMap[id] || { stallId: id, stallName: '', category: '', teamName: '', active: true };
    stallStats[id] = {
      stallId: id,
      stallName: meta.stallName || '',
      category: meta.category || '',
      teamName: meta.teamName || '',
      active: meta.active !== false,
      qrScans: 0,
      totalVotes: 0,
      cleanlinessHygiene: 0,
      decorationAmbience: 0,
      serviceHospitality: 0,
      teamCoordination: 0,
      valueForMoney: 0,
      bestMarketing: 0,
      disciplineEtiquettes: 0,
      bestTasteTogether: 0,
      expRatingSum: 0,
      expRatingCount: 0
    };
  }

  reviews.forEach(r => {
    const score = Number(r.overallExperience) || 0;
    expSum += score;
    if (score >= 1 && score <= 10) expDistribution[score]++;

    if (r.createdAtIso && r.createdAtIso.startsWith(todayStr)) {
      todayCount++;
    }

    if (r.scannedStallId && stallStats[r.scannedStallId]) {
      stallStats[r.scannedStallId].qrScans++;
    }

    const noms = r.stallNominations || {};
    const votedStallsInThisReview = new Set();

    Object.keys(PARAM_LABELS).forEach(paramKey => {
      const targetId = noms[paramKey];
      if (targetId && stallStats[targetId]) {
        stallStats[targetId][paramKey]++;
        stallStats[targetId].totalVotes++;
        votedStallsInThisReview.add(targetId);
      }
    });

    votedStallsInThisReview.forEach(sId => {
      stallStats[sId].expRatingSum += score;
      stallStats[sId].expRatingCount++;
    });
  });

  const stallArray = Object.values(stallStats).map(s => ({
    ...s,
    avgEventScore: s.expRatingCount > 0 ? Number((s.expRatingSum / s.expRatingCount).toFixed(2)) : 0
  }));

  const sortedByVotes = [...stallArray].sort((a, b) => b.totalVotes - a.totalVotes || b.avgEventScore - a.avgEventScore);
  const overallAvgRating = totalReviews > 0 ? Number((expSum / totalReviews).toFixed(2)) : 0;

  return {
    kpis: {
      totalStalls,
      activeStalls,
      totalReviews,
      overallAvgRating,
      feedbackToday: todayCount,
      mostVotedStall: sortedByVotes[0] || null,
      lowestVotedStall: sortedByVotes[sortedByVotes.length - 1] || null
    },
    expDistribution,
    stallStats: stallArray,
    top10Stalls: sortedByVotes.slice(0, 10),
    lowest10Stalls: [...sortedByVotes].reverse().slice(0, 10)
  };
}

// POST /api/admin/login - Verify Firebase ID token and confirm admin role
router.post('/login', verifyAdmin, (req, res) => {
  return res.status(200).json({
    success: true,
    admin: {
      uid: req.user.uid,
      email: req.user.email
    }
  });
});

// GET /api/admin/stalls - List all 74 stalls
router.get('/stalls', verifyAdmin, async (req, res) => {
  try {
    const snap = await db.collection('stalls').orderBy('stallId', 'asc').get();
    const stalls = [];
    snap.forEach(doc => stalls.push(doc.data()));
    return res.status(200).json({ success: true, stalls });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/admin/stalls - Create or initialize stall record
router.post('/stalls', verifyAdmin, async (req, res) => {
  try {
    const { stallId, stallName, description, category, teamName, active, qrUrl } = req.body;
    const cleanId = String(stallId || '').toUpperCase().trim();
    if (!/^STALL-0(0[1-9]|[1-6][0-9]|7[0-4])$/.test(cleanId)) {
      return res.status(400).json({ success: false, message: 'Stall ID must be STALL-001 through STALL-074.' });
    }

    const payload = {
      stallId: cleanId,
      stallName: String(stallName || '').trim(),
      description: String(description || '').trim(),
      category: String(category || '').trim(),
      teamName: String(teamName || '').trim(),
      active: active !== false,
      qrUrl: String(qrUrl || `${process.env.PUBLIC_REVIEW_BASE_URL || 'https://review.eklavyapublicschool.edu.in'}/review.html?stall=${cleanId}`),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    };

    await db.collection('stalls').doc(cleanId).set(payload, { merge: true });
    return res.status(200).json({ success: true, stall: payload });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/admin/stalls/:stallId - Update stall metadata
router.put('/stalls/:stallId', verifyAdmin, async (req, res) => {
  try {
    const cleanId = String(req.params.stallId || '').toUpperCase().trim();
    const updates = {};
    ['stallName', 'description', 'category', 'teamName', 'qrUrl'].forEach(field => {
      if (req.body[field] !== undefined) updates[field] = String(req.body[field]).trim();
    });
    if (req.body.active !== undefined) updates.active = Boolean(req.body.active);
    updates.updatedAt = admin.firestore.FieldValue.serverTimestamp();

    await db.collection('stalls').doc(cleanId).set({ stallId: cleanId, ...updates }, { merge: true });
    return res.status(200).json({ success: true, stallId: cleanId, updates });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/admin/stalls/:stallId - Clear/reset stall configuration
router.delete('/stalls/:stallId', verifyAdmin, async (req, res) => {
  try {
    const cleanId = String(req.params.stallId || '').toUpperCase().trim();
    await db.collection('stalls').doc(cleanId).delete();
    return res.status(200).json({ success: true, message: `Stall ${cleanId} record deleted.` });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/admin/reviews - Paginated / filtered reviews list
router.get('/reviews', verifyAdmin, async (req, res) => {
  try {
    const snap = await db.collection('reviews').orderBy('createdAt', 'desc').get();
    const reviews = [];
    snap.forEach(doc => {
      const d = doc.data();
      const ts = d.createdAt && d.createdAt.toDate ? d.createdAt.toDate().toISOString() : null;
      reviews.push({ ...d, createdAtIso: ts });
    });
    return res.status(200).json({ success: true, reviews });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/admin/dashboard & /api/admin/analytics
router.get(['/dashboard', '/analytics'], verifyAdmin, async (req, res) => {
  try {
    const [stallsSnap, reviewsSnap] = await Promise.all([
      db.collection('stalls').get(),
      db.collection('reviews').orderBy('createdAt', 'desc').get()
    ]);

    const stallsMap = {};
    stallsSnap.forEach(doc => { stallsMap[doc.id] = doc.data(); });

    const reviews = [];
    reviewsSnap.forEach(doc => {
      const d = doc.data();
      const ts = d.createdAt && d.createdAt.toDate ? d.createdAt.toDate().toISOString() : null;
      reviews.push({ ...d, createdAtIso: ts });
    });

    const analytics = computeAnalytics(stallsMap, reviews);
    return res.status(200).json({
      success: true,
      ...analytics,
      recentReviews: reviews.slice(0, 15)
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/admin/export - Server-side multi-sheet XLSX export
router.get('/export', verifyAdmin, async (req, res) => {
  try {
    const stallFilter = req.query.stallId ? String(req.query.stallId).toUpperCase().trim() : null;
    const [stallsSnap, reviewsSnap] = await Promise.all([
      db.collection('stalls').get(),
      db.collection('reviews').orderBy('createdAt', 'desc').get()
    ]);

    const stallsMap = {};
    stallsSnap.forEach(doc => { stallsMap[doc.id] = doc.data(); });

    let reviews = [];
    reviewsSnap.forEach(doc => {
      const d = doc.data();
      const dt = d.createdAt && d.createdAt.toDate ? d.createdAt.toDate() : new Date();
      reviews.push({
        ...d,
        createdAtIso: dt.toISOString(),
        dateStr: dt.toLocaleDateString('en-IN'),
        timeStr: dt.toLocaleTimeString('en-IN')
      });
    });

    if (stallFilter) {
      reviews = reviews.filter(r =>
        r.scannedStallId === stallFilter ||
        Object.values(r.stallNominations || {}).includes(stallFilter)
      );
    }

    const analytics = computeAnalytics(stallsMap, reviews);

    // SHEET 1 - ALL FEEDBACK
    const sheet1Rows = reviews.map(r => ({
      'Feedback ID': r.feedbackId,
      'Scanned QR Stall': r.scannedStallId || 'Direct',
      'Full Name': r.fullName,
      'Mobile Number': r.mobileNumber,
      'Experience Rating (1-10)': r.overallExperience,
      'A) Cleanliness & Hygiene': r.stallNominations?.cleanlinessHygiene || '',
      'B) Best Decoration & Ambience': r.stallNominations?.decorationAmbience || '',
      'C) Best Service & Hospitality': r.stallNominations?.serviceHospitality || '',
      'D) Best Team Coordination': r.stallNominations?.teamCoordination || '',
      'E) Value for Money': r.stallNominations?.valueForMoney || '',
      'F) Best Marketing': r.stallNominations?.bestMarketing || '',
      'G) Discipline & Etiquettes': r.stallNominations?.disciplineEtiquettes || '',
      'H) Best Taste Together': r.stallNominations?.bestTasteTogether || '',
      'What Liked Most @ Bal Mela': r.likedMost,
      'Suggestions / Improvement': r.suggestions || '',
      'Date': r.dateStr,
      'Time': r.timeStr
    }));

    // SHEET 2 - STALL SUMMARY
    const sheet2Rows = analytics.stallStats.map(s => ({
      'Stall ID': s.stallId,
      'Stall Name': s.stallName || 'Unassigned',
      'Total Parameter Votes': s.totalVotes,
      'Direct QR Scans': s.qrScans,
      'A) Cleanliness & Hygiene': s.cleanlinessHygiene,
      'B) Decoration & Ambience': s.decorationAmbience,
      'C) Service & Hospitality': s.serviceHospitality,
      'D) Team Coordination': s.teamCoordination,
      'E) Value for Money': s.valueForMoney,
      'F) Best Marketing': s.bestMarketing,
      'G) Discipline & Etiquettes': s.disciplineEtiquettes,
      'H) Best Taste Together': s.bestTasteTogether,
      'Avg Event Rating (Voters)': s.avgEventScore
    }));

    // SHEET 3 - TOP 10 STALLS
    const sheet3Rows = analytics.top10Stalls.map((s, idx) => ({
      'Rank': idx + 1,
      'Stall ID': s.stallId,
      'Stall Name': s.stallName || s.stallId,
      'Total Parameter Votes': s.totalVotes,
      'Avg Voter Event Rating (1-10)': s.avgEventScore
    }));

    // SHEET 4 - RATING ANALYSIS
    const sheet4Rows = [
      { Metric: 'Total Responses', Value: analytics.kpis.totalReviews },
      { Metric: 'Average Event Rating (out of 10)', Value: analytics.kpis.overallAvgRating },
      { Metric: 'Active Stalls', Value: analytics.kpis.activeStalls },
      ...Object.entries(analytics.expDistribution).map(([score, count]) => ({
        Metric: `Rating ${score}/10 Count`,
        Value: count
      }))
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sheet1Rows), 'ALL FEEDBACK');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sheet2Rows), 'STALL SUMMARY');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sheet3Rows), 'TOP 10 STALLS');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sheet4Rows), 'RATING ANALYSIS');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Disposition', 'attachment; filename="EPS_Bal_Mela_2026_Report.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    return res.send(buffer);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
