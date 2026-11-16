const express = require("express");
const router = express.Router();
const {  isNotLoggedIn, isLoggedIn } = require("../lib/auth");



router.get('/dashboard/comerciales',isLoggedIn,  function(req, res) {
   let render ="dashboard/dashboard";
    res.render(render);
}); 

module.exports = router;