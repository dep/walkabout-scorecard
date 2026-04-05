// https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Prevent Metro from trying to bundle .wasm files (used by expo-sqlite web worker).
// This app targets iOS/Android only — wasm is not needed.
config.resolver.assetExts = config.resolver.assetExts.filter(ext => ext !== 'wasm');
config.resolver.sourceExts = [...config.resolver.sourceExts];

module.exports = config;
