# melt the last second into the first, so a loop has no cut: enc.sh name seconds crf size
n=$1; d=$2; mkdir -p web/film
ffmpeg -loglevel error -y -i raw/$n.mp4 -filter_complex "[0]split[a][b];[a]trim=0:1,setpts=PTS-STARTPTS[h];[b]trim=1:$((d+1)),setpts=PTS-STARTPTS[m];[m][h]xfade=transition=fade:duration=1:offset=$((d-1)),scale=${4:-1600}:-2,format=yuv420p" -an -c:v libx264 -preset slow -crf ${3:-26} -movflags +faststart -profile:v high web/film/$n.mp4
