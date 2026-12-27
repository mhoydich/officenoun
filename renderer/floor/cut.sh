#!/bin/bash
# cut.sh: v2a.264 and v2b.264 with the sound, into sixty pieces each, on exact time
cd /tmp/wk/all
for k in a b; do ffmpeg -y -loglevel error -framerate 30 -i v2$k.264 -c copy -bsf:v "setts=ts=N*3000:duration=3000:time_base=1/90000" -video_track_timescale 90000 v2$k.mp4; rm -rf seg$k; mkdir seg$k; ffmpeg -y -loglevel error -i v2$k.mp4 -i loop.aac -map 0:v -map 1:a -c copy -t 360 -f hls -hls_time 6 -hls_list_size 0 -hls_segment_type mpegts -hls_segment_filename seg$k/%03d.ts seg$k/x.m3u8; done; rm -f v2a.mp4 v2b.mp4
ls sega/*.ts | wc -l; sed -n 5,8p sega/x.m3u8; tail -3 sega/x.m3u8
