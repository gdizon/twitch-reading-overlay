export function authenticateMixItUp(req, res, next) {
  const apiKey = req.get("X-API-Key");
  const expectedKey = process.env.MIXITUP_API_KEY;

  if (!expectedKey) {
    return res.status(500).json({
      success: false,
      message: "Mix It Up authentication is not configured.",
    });
  }

  if (!apiKey || apiKey !== expectedKey) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized request.",
    });
  }

  next();
}