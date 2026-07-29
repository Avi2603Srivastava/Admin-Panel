const jwt = require("jsonwebtoken");

const protect = (req, res, next) => {
//  console.log("Route:", req.method, req.originalUrl);
//   console.log("Authorization:", req.headers.authorization);

  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "No token provided",
    });
  }

  try {
    const token = authHeader.split(" ")[1];

    // console.log("Token:", token);

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // console.log("Decoded:", decoded);

    req.user = decoded;
    next();
  } catch (err) {
    console.log("JWT ERROR:", err);

    return res.status(401).json({
      success: false,
      message: err.message,
    });
  }
};

module.exports = { protect };

// const jwt = require('jsonwebtoken'); 

// const protect = (req, res, next) => {
 

//   if (!req.headers.authorization) {
//     return res.status(401).json({
//       success: false,
//       message: "No Authorization Header"
//     });
//   }

//   try {
//     const token = req.headers.authorization.split(" ")[1];

   

//     const decoded = jwt.verify(token, process.env.JWT_SECRET);

    

//     req.user = decoded;

//     next();
//   } catch (err) {
//     console.log("JWT ERROR:", err.message);

//     return res.status(401).json({
//       success: false,
//       message: err.message
//     });
//   }
// };

// module.exports = { protect };