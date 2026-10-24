const azureTTSVoice = require("./voice/azureTTSVoice");
const amazonPollyVoice = require("./voice/amazonPollyVoice");
const openaiTTSVoice = require("./voice/openaiTTSVoice");
const elevenlabsTTSVoice = require("./voice/elevenlabsTTSVoice");
const grokTTSVoice = require("./voice/grokTTSVoice");
const multiTTSVoice = require("./voice/multiTTSVoice");
const ttsServerVoice = require("./voice/ttsServerVoice");
const chatTTSUIVoice = require("./voice/chatTTSUIVoice");
const chatTTSVoice = require("./voice/chatTTSVoice");
const coquiTTSVoice = require("./voice/coquiTTSVoice");

const voicePlugins = {
  "azure-tts-voice-plugin": azureTTSVoice,
  "amazon-polly-voice-plugin": amazonPollyVoice,
  "openai-tts-voice-plugin": openaiTTSVoice,
  "elevenlabs-tts-voice-plugin": elevenlabsTTSVoice,
  "grok-tts-voice-plugin": grokTTSVoice,
  "multitts-voice-plugin": multiTTSVoice,
  "ttsserver-voice-plugin": ttsServerVoice,
  "chatttsui-voice-plugin": chatTTSUIVoice,
  "chattts-voice-plugin": chatTTSVoice,
  "coquitts-voice-plugin": coquiTTSVoice,
};

const getVoicePlugin = (key) =>
  Object.prototype.hasOwnProperty.call(voicePlugins, key)
    ? voicePlugins[key]
    : undefined;
const isVoicePluginKey = (key) =>
  Object.prototype.hasOwnProperty.call(voicePlugins, key);

module.exports = { getVoicePlugin, isVoicePluginKey };
