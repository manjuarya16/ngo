import fs from "fs-extra";
import logger from "jet-logger";
import childProcess from "child_process";
import path from "path";

/**
 * Start
 */
(async () => {
  try {
    // Remove current build
    await remove("./dist/");
    await exec("npm run lint", "./");
    await exec("tsc --build tsconfig.prod.json", "./");
    // Copy
    if (await fs.pathExists("./src/public")) {
      await copy("./src/public", "./dist/public");
    }
    if (await fs.pathExists("./src/views")) {
      await copy("./src/views", "./dist/views");
    }
    if (await fs.pathExists("./src/database/db.ts")) {
      await copy("./src/database/db.ts", "./dist/database/db.js");
    }
    if (await fs.pathExists("./src/dist")) {
      await copy("./src/dist", "./dist/dist");
    }
    if (await fs.pathExists("./temp/config.js")) {
      await copy("./temp/config.js", "./config.js");
    }
    if (await fs.pathExists("./temp/src")) {
      await copy("./temp/src", "./dist");
    }
    if (await fs.pathExists("./temp/")) {
      await remove("./temp/");
    }

    logger.info("---------------------------------------------");
    logger.info("Build completed successfully! Built files list:");
    await printBuildFiles("./dist/");
    logger.info("---------------------------------------------");
  } catch (err) {
    logger.err(err);
    // eslint-disable-next-line n/no-process-exit
    process.exit(1);
  }
})();

/**
 * Recursively list and print all built files
 */
async function printBuildFiles(
  dir: string,
  baseDir: string = dir,
): Promise<void> {
  if (!(await fs.pathExists(dir))) return;
  const files = await fs.readdir(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = await fs.stat(fullPath);
    if (stat.isDirectory()) {
      await printBuildFiles(fullPath, baseDir);
    } else {
      const relPath = path.relative(baseDir, fullPath);
      logger.info(`  Built: dist/${relPath.replace(/\\/g, "/")}`);
    }
  }
}

/**
 * Remove file
 */
function remove(loc: string): Promise<void> {
  return new Promise((res, rej) => {
    return fs.remove(loc, (err) => {
      return !!err ? rej(err) : res();
    });
  });
}

/**
 * Copy file.
 */
function copy(src: string, dest: string): Promise<void> {
  return new Promise((res, rej) => {
    return fs.copy(src, dest, (err) => {
      return !!err ? rej(err) : res();
    });
  });
}

/**
 * Do command line command.
 */
function exec(cmd: string, loc: string): Promise<void> {
  return new Promise((res, rej) => {
    return childProcess.exec(cmd, { cwd: loc }, (err, stdout, stderr) => {
      if (!!stdout) {
        logger.info(stdout);
      }
      if (!!stderr) {
        logger.warn(stderr);
      }
      return !!err ? rej(err) : res();
    });
  });
}
