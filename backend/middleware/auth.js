const { findUserById, isAdmin } = require('../database');

function requireAuth(req, res, next) {
  const userId = req.headers['x-user-id'];
  
  if (!userId) {
    return res.status(401).json({ error: '未登录，请先登录' });
  }
  
  const user = findUserById(userId);
  if (!user) {
    return res.status(401).json({ error: '用户不存在' });
  }
  
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: '未登录，请先登录' });
  }
  
  if (!isAdmin(req.user.id)) {
    return res.status(403).json({ error: '权限不足，需要管理员权限' });
  }
  
  next();
}

module.exports = {
  requireAuth,
  requireAdmin
};
