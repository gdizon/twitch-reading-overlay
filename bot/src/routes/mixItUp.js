import express from "express";

const router = express.Router();

router.post("/test", express.text({
  type: "*/*",
  limit: "4kb",
}), (req, res) => {
  const userId = req.get("X-Twitch-User-Id");
  const username = req.get("X-Twitch-Username");
  const args = req.body;

  if (!userId || !username) {
    return res.status(400).json({
      message: "Missing Twitch user information",
    });
  }

  console.log("[Mix It Up] Request received");
  console.log("User ID:", userId);
  console.log("Username:", username);
  console.log("Arguments:", args);

  return res.json({
    success: true,
    message: `@${username}, Mix It Up is connected!`,
  });
});

export default router;