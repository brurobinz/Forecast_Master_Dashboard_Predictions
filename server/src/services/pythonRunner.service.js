const { spawn } = require("child_process");

function runPythonScript(scriptPath, args = []) {
  return new Promise((resolve, reject) => {
    const pythonBin = process.env.PYTHON_BIN || "python";

    const child = spawn(pythonBin, [scriptPath, ...args], {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
      env: {
        ...process.env,
        PYTHONIOENCODING: "utf-8",
      },
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString("utf8");
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString("utf8");
    });

    child.on("error", (err) => {
      reject(
        new Error(
          `Failed to start Python process.\nSCRIPT: ${scriptPath}\nERROR: ${err.message}`
        )
      );
    });

    child.on("close", (code) => {
      const trimmedStdout = (stdout || "").trim();
      const trimmedStderr = (stderr || "").trim();

      if (code !== 0) {
        return reject(
          new Error(
            [
              `Python exited with code ${code}.`,
              `SCRIPT: ${scriptPath}`,
              trimmedStdout ? `STDOUT:\n${trimmedStdout}` : "STDOUT:\n<empty>",
              trimmedStderr ? `STDERR:\n${trimmedStderr}` : "STDERR:\n<empty>",
            ].join("\n")
          )
        );
      }

      if (!trimmedStdout) {
        return reject(
          new Error(
            [
              "Python did not return valid JSON.",
              `SCRIPT: ${scriptPath}`,
              "STDOUT:\n<empty>",
              trimmedStderr ? `STDERR:\n${trimmedStderr}` : "STDERR:\n<empty>",
            ].join("\n")
          )
        );
      }

      try {
        const parsed = JSON.parse(trimmedStdout);
        resolve(parsed);
      } catch (err) {
        reject(
          new Error(
            [
              "Python did not return valid JSON.",
              `SCRIPT: ${scriptPath}`,
              `PARSE ERROR: ${err.message}`,
              `STDOUT:\n${trimmedStdout}`,
              trimmedStderr ? `STDERR:\n${trimmedStderr}` : "STDERR:\n<empty>",
            ].join("\n")
          )
        );
      }
    });
  });
}

module.exports = { runPythonScript };