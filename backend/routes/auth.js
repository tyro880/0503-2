const express = require('express');
const router = express.Router();
const { 
  readUsers, 
  writeUsers, 
  readFamilyMembers, 
  writeFamilyMembers,
  getNextUserId,
  getNextFamilyMemberId,
  findUserByUsername,
  getFamilyMemberByUserId
} = require('../database');
const { requireAuth } = require('../middleware/auth');

router.post('/login', (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: '用户名和密码不能为空' });
    }
    
    const user = findUserByUsername(username);
    
    if (!user) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }
    
    if (user.password !== password) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }
    
    const familyMember = getFamilyMemberByUserId(user.id);
    
    res.json({
      user: {
        id: user.id,
        username: user.username,
        real_name: user.real_name,
        role: user.role
      },
      family_member: familyMember
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/me', requireAuth, (req, res) => {
  try {
    const familyMember = getFamilyMemberByUserId(req.user.id);
    
    res.json({
      user: {
        id: req.user.id,
        username: req.user.username,
        real_name: req.user.real_name,
        role: req.user.role
      },
      family_member: familyMember
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/family-members', requireAuth, (req, res) => {
  try {
    const members = readFamilyMembers();
    res.json(members);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
