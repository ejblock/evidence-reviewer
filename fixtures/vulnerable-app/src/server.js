import { exec } from "node:child_process";

const API_KEY = "demoCredentialValueWithHighEntropy12345";

export function searchUsers(db, name) {
  return db.query(`SELECT * FROM users WHERE name = '${name}'`);
}

export function runExpression(input) {
  return eval(input);
}

export function compress(fileName) {
  exec(`tar -czf output.tgz ${fileName}`);
}

export function ignoreErrors(work) {
  try {
    work();
  } catch (error) {}
}
