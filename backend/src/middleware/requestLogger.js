// Global request logger.
// Logs one line per request AFTER the response is sent, in the format:
//   [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]
// e.g. [GET] [/api/v1/doctors] [200] [15.32 ms]
function requestLogger(req, res, next) {
  const startTime = process.hrtime.bigint(); // high-resolution start time

  // 'finish' fires when the response has been fully sent,
  // so res.statusCode is the final status code.
  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - startTime) / 1e6;
    console.log(
      `[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${durationMs.toFixed(2)} ms]`
    );
  });

  next();
}

module.exports = requestLogger;
