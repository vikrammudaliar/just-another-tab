# encx.sh raw out seconds crf start : loop with the last second melting into the first
ffmpeg -loglevel error -y -ss ${5:-0} -i raw/$1.mp4 -filter_complex "[0]split[a][b];[a]trim=0:1,setpts=PTS-STARTPTS[h];[b]trim=1:$(($3+1)),setpts=PTS-STARTPTS[m];[m][h]xfade=transition=fade:duration=1:offset=$(($3-1)),scale=1600:-2,format=yuv420p" -an -c:v libx264 -preset slow -crf $4 -movflags +faststart -profile:v high web/film/$2.mp4
ffmpeg -loglevel error -y -i web/film/$2.mp4 -frames:v 1 -quality 82 web/img/$2.webp
