@echo off
setlocal EnableExtensions
title xPengu encoder

rem ============================================================================
rem  encode-best.bat
rem  Drag one or more videos onto this file.
rem  Makes ONE best-quality MP4 per video: max 1080p (never upscaled), with the
rem  xPengu watermark in the top-right corner. Original files are never touched.
rem
rem  Needs ffmpeg and ffprobe on PATH, and xpengu-watermark.png in this folder.
rem  Output: same folder as the video, named  <name>-best.mp4
rem  Smaller files: change  set CRF=18  to 20 or 22 (higher = smaller, softer).
rem ============================================================================

set CRF=18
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

set "FC=[0:v]scale='if(gt(iw,ih),-2,min(1080,iw))':'if(gt(iw,ih),min(1080,ih),-2)'[v];[1:v]scale=%WMW%:-1,format=rgba,colorchannelmixer=aa=0.6[w];[v][w]overlay=W-w-%MARG%:%MARG%,format=yuv420p[out]"

ffmpeg -hide_banner -loglevel warning -stats -y -i "%IN%" -i "%WMFILE%" -filter_complex "%FC%" -map "[out]" -map 0:a? -c:v libx264 -preset %PRESET% -crf %CRF% -profile:v high -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 192k "%OUT%"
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
