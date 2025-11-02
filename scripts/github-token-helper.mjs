#!/usr/bin/env node
import process from "node:process";

const tokens = {
  GITHUB_TOKEN: process.env.GITHUB_TOKEN,
  NODE_AUTH_TOKEN: process.env.NODE_AUTH_TOKEN,
  NPM_TOKEN: process.env.NPM_TOKEN,
};

const token = tokens.GITHUB_TOKEN || tokens.NODE_AUTH_TOKEN || tokens.NPM_TOKEN;

if (!token) {
  console.error(
    "[canvas-lens] Missing GitHub Packages token. Set GITHUB_TOKEN, NODE_AUTH_TOKEN, or NPM_TOKEN with read:packages scope before running npm install."
  );
  process.exit(1);
}

process.stdout.write(token);
