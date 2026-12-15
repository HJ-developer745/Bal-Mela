const { admin, db } = require('./firebase-admin');

async function seed74Stalls() {
  const baseUrl = process.env.PUBLIC_REVIEW_BASE_URL || 'https://review.eklavyapublicschool.edu.in';
  const batch = db.batch();

  for (let i = 1; i <= 74; i++) {
    const stallId = `STALL-${String(i).padStart(3, '0')}`;
    const ref = db.collection('stalls').doc(stallId);
    batch.set(ref, {
      stallId,
      stallName: '',
      description: '',
      category: '',
      teamName: '',
      active: true,
      qrUrl: `${baseUrl}/review.html?stall=${stallId}`,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
  }

  await batch.commit();
  console.log('Successfully initialized 74 stall slots (STALL-001 to STALL-074) in Firestore.');
  process.exit(0);
}

seed74Stalls().catch(err => {
  console.error('Seed error:', err);
  process.exit(1);
});
