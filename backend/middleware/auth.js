const { auth, db } = require('../firebase-admin');

async function verifyAdmin(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Missing or invalid authorization token.' });
    }

    const idToken = authHeader.split('Bearer ')[1].trim();
    const decodedToken = await auth.verifyIdToken(idToken);

    let isAdmin = decodedToken.admin === true;
    if (!isAdmin) {
      const adminDoc = await db.collection('admins').doc(decodedToken.uid).get();
      if (adminDoc.exists && adminDoc.data().active !== false) {
        isAdmin = true;
      }
    }

    if (!isAdmin) {
      return res.status(403).json({ success: false, message: 'Forbidden: Administrator privileges required.' });
    }

    req.user = decodedToken;
    next();
  } catch (error) {
    console.error('Auth verification error:', error.message);
    return res.status(401).json({ success: false, message: 'Unauthorized: Token verification failed.' });
  }
}

module.exports = { verifyAdmin };
