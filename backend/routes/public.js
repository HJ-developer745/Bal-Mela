const express = require('express');
const router = express.Router();
const { db } = require('../firebase-admin');

// GET /api/stalls/:stallId - Fetch public stall metadata (scanned stall context)
router.get('/stalls/:stallId', async (req, res) => {
  try {
    const rawId = (req.params.stallId || '').toUpperCase().trim();
    if (!/^STALL-0(0[1-9]|[1-6][0-9]|7[0-4])$/.test(rawId)) {
      return res.status(400).json({ success: false, message: 'Invalid Stall ID format. Expected STALL-001 to STALL-074.' });
    }

    const docRef = db.collection('stalls').doc(rawId);
    const docSnap = await docRef.get();

    if (!docSnap.exists) {
      return res.status(200).json({
        success: true,
        stall: {
          stallId: rawId,
          stallName: '',
          category: 'Bal Mela 2026 Stall',
          description: '',
          teamName: '',
          active: true
        }
      });
    }

    const data = docSnap.data();
    return res.status(200).json({
      success: true,
      stall: {
        stallId: data.stallId || rawId,
        stallName: data.stallName || '',
        category: data.category || '',
        description: data.description || '',
        teamName: data.teamName || '',
        active: data.active !== false
      }
    });
  } catch (error) {
    console.error('GET /api/stalls/:stallId error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load stall information.' });
  }
});

// GET /api/stalls - Public list of active stall numbers & configured names for dropdown selectors
router.get('/stalls', async (req, res) => {
  try {
    const snapshot = await db.collection('stalls').orderBy('stallId', 'asc').get();
    const stalls = [];
    snapshot.forEach(doc => {
      const d = doc.data();
      if (d.active !== false) {
        stalls.push({
          stallId: d.stallId,
          stallName: d.stallName || '',
          category: d.category || ''
        });
      }
    });
    return res.status(200).json({ success: true, stalls });
  } catch (error) {
    console.error('GET /api/stalls error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch stalls list.' });
  }
});

module.exports = router;
