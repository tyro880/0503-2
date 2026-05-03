const express = require('express');
const router = express.Router();
const {
  getDailyDosingStats,
  getWeeklyMemberAdherence,
  calculateReplenishmentPrediction,
  getFamilyMemberByUserId,
  isAdmin
} = require('../database');
const { requireAuth } = require('../middleware/auth');

router.get('/daily-dosing', requireAuth, (req, res) => {
  try {
    const userId = req.user.id;
    const userMember = getFamilyMemberByUserId(userId);
    const userIsAdmin = isAdmin(userId);
    
    let memberId = req.query.member_id;
    
    if (memberId !== undefined && memberId !== null && memberId !== '') {
      memberId = parseInt(memberId);
      if (!userIsAdmin && userMember && memberId !== userMember.id) {
        return res.status(403).json({ error: '无权查看其他成员数据' });
      }
    } else {
      if (!userIsAdmin && userMember) {
        memberId = userMember.id;
      } else {
        memberId = null;
      }
    }
    
    const stats = getDailyDosingStats(memberId === null ? null : memberId);
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/weekly-adherence', requireAuth, (req, res) => {
  try {
    const userId = req.user.id;
    const userIsAdmin = isAdmin(userId);
    const userMember = getFamilyMemberByUserId(userId);
    
    const data = getWeeklyMemberAdherence();
    
    if (!userIsAdmin && userMember) {
      const filtered = data.filter(d => d.member_id === userMember.id);
      return res.json(filtered);
    }
    
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/replenishment', requireAuth, (req, res) => {
  try {
    const userId = req.user.id;
    const userIsAdmin = isAdmin(userId);
    const userMember = getFamilyMemberByUserId(userId);
    
    let memberId = req.query.member_id;
    if (memberId !== undefined && memberId !== null && memberId !== '') {
      memberId = parseInt(memberId);
      if (!userIsAdmin && userMember && memberId !== userMember.id) {
        return res.status(403).json({ error: '无权查看其他成员数据' });
      }
    } else {
      if (!userIsAdmin && userMember) {
        memberId = userMember.id;
      } else {
        memberId = null;
      }
    }
    
    let data = calculateReplenishmentPrediction();
    
    if (memberId !== null) {
      data = data.filter(d => d.member_id === memberId);
    }
    
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
