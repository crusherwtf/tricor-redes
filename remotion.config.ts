import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
// Sin esto el h264 sale en yuvj420p (rango completo) y en algunos Android se ve en negro.
Config.setColorSpace("bt709");
Config.setPixelFormat("yuv420p");
