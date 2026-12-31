#!/bin/bash
# encode.sh <lossless.mkv> <sound.wav> <out.mp4> [mbps=18] [fps=60]. H.264 High, yuv420p, bt709, closed GOP, AAC, faststart.
set -e; in=$1 snd=$2 out=$3 mb=${4:-18} fps=${5:-60}; level=$([ "$mb" -gt 30 ] && echo 5.2 || echo 4.2); vf="fps=$fps,scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p"
c=(-c:v libx264 -profile:v high -level $level -preset slow -tune animation -b:v ${mb}M -maxrate $((mb * 13 / 10))M -bufsize $((mb * 2))M -g $((fps * 2)) -flags +cgop -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv)
log=$(mktemp -u); ffmpeg -v error -y -i "$in" -vf "$vf" "${c[@]}" -pass 1 -passlogfile "$log" -an -f null /dev/null
ffmpeg -v error -y -i "$in" -i "$snd" -vf "$vf" "${c[@]}" -pass 2 -passlogfile "$log" -c:a aac -b:a 256k -ar 48000 -ac 2 -movflags +faststart -map 0:v -map 1:a -shortest "$out"; rm -f "$log"*
