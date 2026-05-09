/**
 * HLS Converter Utility
 * Converts MP4 files to HLS (.m3u8 + .ts segments) using ffmpeg
 *
 * Usage: node utils/hls-converter.js input.mp4 output-dir/
 * Or programmatically: convertToHls(inputPath, outputDir)
 *
 * Prerequisites: ffmpeg must be installed
 *   Ubuntu/Debian: sudo apt install ffmpeg
 *   macOS: brew install ffmpeg
 *   Windows: https://ffmpeg.org/download.html
 */

const { exec, execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const convertToHls = (inputPath, outputDir, options = {}) => {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(inputPath)) {
      return reject(new Error(`Input file not found: ${inputPath}`));
    }

    fs.mkdirSync(outputDir, { recursive: true });

    const {
      segmentDuration = 6,         // seconds per .ts segment
      hlsListSize = 0,             // 0 = keep all segments in playlist
      videoBitrate = '1500k',
      audioBitrate = '128k',
      resolution = '1920x1080',    // null to keep original
    } = options;

    const outputName = path.basename(inputPath, path.extname(inputPath));
    const m3u8Path = path.join(outputDir, `${outputName}.m3u8`);
    const segmentPattern = path.join(outputDir, `${outputName}_%03d.ts`);

    const resolutionFlag = resolution ? `-s ${resolution}` : '';

    // ffmpeg command for HLS conversion
    const cmd = [
      'ffmpeg',
      `-i "${inputPath}"`,                          // input
      '-codec:v libx264',                           // H.264 video codec
      '-codec:a aac',                               // AAC audio
      `-b:v ${videoBitrate}`,                       // video bitrate
      `-b:a ${audioBitrate}`,                       // audio bitrate
      resolutionFlag,
      '-hls_time', segmentDuration,                 // segment length
      '-hls_list_size', hlsListSize,                // playlist size
      '-hls_segment_filename', `"${segmentPattern}"`, // segment naming
      '-hls_flags', 'delete_segments',              // cleanup old segments
      '-f hls',                                     // output format
      `"${m3u8Path}"`,                              // output playlist
    ].filter(Boolean).join(' ');

    console.log(`\n🎬 Converting to HLS: ${inputPath}`);
    console.log(`📁 Output: ${outputDir}`);
    console.log(`⚙️  Command: ${cmd}\n`);

    exec(cmd, (error, stdout, stderr) => {
      if (error) {
        console.error('FFmpeg error:', stderr);
        return reject(new Error(`HLS conversion failed: ${error.message}`));
      }
      console.log(`✅ HLS conversion complete: ${m3u8Path}`);
      resolve({ m3u8Path, segmentPattern, outputDir });
    });
  });
};

// Get video duration using ffprobe
const getVideoDuration = (filePath) => {
  try {
    const result = execSync(
      `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${filePath}"`,
      { encoding: 'utf8' }
    );
    return Math.floor(parseFloat(result.trim()));
  } catch (err) {
    console.error('ffprobe error:', err.message);
    return 0;
  }
};

// Generate thumbnail at specified timestamp
const generateThumbnail = (inputPath, outputPath, timestamp = '00:00:05') => {
  return new Promise((resolve, reject) => {
    const cmd = `ffmpeg -i "${inputPath}" -ss ${timestamp} -vframes 1 -q:v 2 "${outputPath}"`;
    exec(cmd, (error) => {
      if (error) return reject(error);
      resolve(outputPath);
    });
  });
};

// CLI usage
if (require.main === module) {
  const [,, input, output] = process.argv;
  if (!input || !output) {
    console.log('Usage: node hls-converter.js <input.mp4> <output-dir/>');
    process.exit(1);
  }
  convertToHls(input, output)
    .then(() => process.exit(0))
    .catch(err => { console.error(err); process.exit(1); });
}

module.exports = { convertToHls, getVideoDuration, generateThumbnail };
