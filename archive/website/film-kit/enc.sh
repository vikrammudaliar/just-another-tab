# melt the last second into the first, so the loop has no cut
n=$1; d=$2
ffmpeg -loglevel error -y -i out/$n-raw.mp4 -filter_complex "[0]split[a][b];[a]trim=0:1,setpts=PTS-STARTPTS[h];[b]trim=1:$((d+1)),setpts=PTS-STARTPTS[m];[m][h]xfade=transition=fade:duration=1:offset=$((d-1)),format=yuv420p" -an -c:v libx264 -preset slow -crf ${3:-24} -movflags +faststart -profile:v high web/$n.mp4
