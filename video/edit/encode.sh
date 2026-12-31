#!/bin/bash
# encode.sh <lossless.mkv> <sound.wav> <out.mp4> [max mbps=24] [fps=60]. H.264 High, yuv420p, bt709, closed GOP, AAC, faststart.
# Quality comes first (crf 8) and the ceiling keeps it under the 25 Mbps that X lists for web uploads.
set -e; in=$1 snd=$2 out=$3 mb=${4:-24} fps=${5:-60}; level=$([ "$mb" -gt 50 ] && echo 5.2 || echo 4.2)
ffmpeg -v error -y -i "$in" -i "$snd" -vf "fps=$fps,scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p" \
  -c:v libx264 -profile:v high -level $level -preset medium -tune animation -crf 8 -maxrate ${mb}M -bufsize $((mb * 3 / 2))M -g $((fps * 2)) -flags +cgop -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv \
  -c:a aac -b:a 256k -ar 48000 -ac 2 -movflags +faststart -map 0:v -map 1:a -shortest "$out"
