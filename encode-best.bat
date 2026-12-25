@echo off
setlocal EnableExtensions
title xPengu encoder

rem ============================================================================
rem  encode-best.bat
rem  Drag one or more videos onto this file.
rem  Makes ONE web-ready MP4 per video: max 1080p (never upscaled), with the
rem  xPengu watermark in the top-right corner. Original files are never touched.
rem  Built for fast starts and no stalling: the index sits at the front of the file
rem (faststart), a keyframe every 2 seconds so seeking is instant, and the bitrate
rem  is capped (5 Mbps at 1080p, 3 at 720p) so ordinary connections can keep up.
rem
rem  Needs ffmpeg and ffprobe on PATH, and xpengu-watermark.png in this folder.
rem  Output: same folder as the video, named  <name>-best.mp4
rem  Want even smaller files and smoother playback? Raise CRF to 24.
rem  Want more detail? Lower CRF to 20 (files get bigger, may stall on slow connections).
rem ============================================================================

set CRF=22
set PRESET=slow
set WMFILE=%~dp0xpengu-watermark.png

where ffmpeg >nul 2>nul
if errorlevel 1 goto noffmpeg
where ffprobe >nul 2>nul
if errorlevel 1 goto noffmpeg
if not exist "%WMFILE%" goto nowm
if "%~1"=="" goto nofile

:next
if "%~1"=="" goto done
call :encode "%~1"
shift
goto next

:done
echo.
echo All done.
pause
exit /b 0

:encode
set "IN=%~1"
set "OUT=%~dpn1-best.mp4"
echo.
echo ==== %~nx1 ====
if exist "%OUT%" goto skip

set "VW="
set "VH="
for /f "tokens=1,2 delims=," %%A in ('ffprobe -v error -select_streams v:0 -show_entries stream^=width^,height -of csv^=p^=0 "%IN%"') do set /a VW=%%A & set /a VH=%%B
if not defined VW goto badfile

rem Short side of the output (capped at 1080), used to size the watermark
set /a SHORT=VW
if %VH% LSS %SHORT% set /a SHORT=VH
if %SHORT% GTR 1080 set /a SHORT=1080
set /a WMW=SHORT*20/100/2*2
set /a MARG=SHORT*3/100

rem Bitrate ceiling by size, so a viewer on an ordinary connection never has to wait
set MAXRATE=1500
if %SHORT% GEQ 700 set MAXRATE=3000
if %SHORT% GEQ 1000 set MAXRATE=5000
set /a BUFSIZE=MAXRATE*2

set "FC=[0:v]scale='if(gt(iw,ih),-2,min(1080,iw))':'if(gt(iw,ih),min(1080,ih),-2)'[v];[1:v]scale=%WMW%:-1,format=rgba,colorchannelmixer=aa=0.6[w];[v][w]overlay=W-w-%MARG%:%MARG%,format=yuv420p[out]"

ffmpeg -hide_banner -loglevel warning -stats -y -i "%IN%" -i "%WMFILE%" -filter_complex "%FC%" -map "[out]" -map 0:a? -c:v libx264 -preset %PRESET% -crf %CRF% -maxrate %MAXRATE%k -bufsize %BUFSIZE%k -profile:v high -level 4.1 -pix_fmt yuv420p -force_key_frames "expr:gte(t,n_forced*2)" -movflags +faststart -c:a aac -b:a 128k -ac 2 "%OUT%"
if errorlevel 1 goto failed
echo Saved: %OUT%
exit /b 0

:skip
echo Skipped, already exists: %OUT%
exit /b 0

:badfile
echo Could not read this video: %IN%
exit /b 1

:failed
echo ffmpeg failed on: %IN%
if exist "%OUT%" del "%OUT%"
exit /b 1

:noffmpeg
echo ffmpeg / ffprobe not found. Install ffmpeg and add it to PATH, then try again.
pause
exit /b 1

:nowm
echo Missing xpengu-watermark.png. Put it in the same folder as this file.
pause
exit /b 1

:nofile
echo Drag one or more video files onto this file to encode them.
pause
exit /b 1
