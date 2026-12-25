@echo off
setlocal EnableExtensions
title xPengu video check

rem ============================================================================
rem  check-video.bat
rem  Drag one or more videos onto this file. For each one it tells you:
rem    1. the average bitrate (this decides if it plays smoothly on normal internet)
rem    2. whether it has "fast start" (the index at the front of the file)
rem  Use it on videos that stall or take long to start.
rem  Needs ffmpeg and ffprobe on PATH.
rem ============================================================================

where ffprobe >nul 2>nul
if errorlevel 1 goto noffmpeg
if "%~1"=="" goto nofile

:next
if "%~1"=="" goto done
call :one "%~1"
shift
goto next

:done
echo.
pause
exit /b 0

:one
echo.
echo ==== %~nx1
set "KBPS="
for /f "usebackq tokens=*" %%B in (`ffprobe -v error -show_entries format^=bit_rate -of default^=nw^=1:nk^=1 "%~1"`) do set /a KBPS=%%B/1000
if not defined KBPS goto badfile
echo Average bitrate: %KBPS% kbps
if %KBPS% GTR 6500 echo   TOO HIGH for streaming. Re-run it through encode-best.bat.
if %KBPS% LEQ 6500 echo   OK. 1080p should be 2500 to 5000 kbps, 720p 1500 to 3000.

set "FIRST="
for /f "usebackq tokens=*" %%L in (`ffmpeg -v trace -i "%~1" -frames:v 1 -f null - 2^>^&1 ^| findstr /i /c:"type:'moov'" /c:"type:'mdat'"`) do if not defined FIRST set "FIRST=%%L"
echo %FIRST% | findstr /i "moov" >nul
if errorlevel 1 (
  echo Fast start: NO. The whole file has to download before it can play. Re-run it through encode-best.bat.
) else (
  echo Fast start: YES
)
exit /b 0

:badfile
echo Could not read this file.
exit /b 1

:noffmpeg
echo ffmpeg / ffprobe not found. Install ffmpeg and add it to PATH.
pause
exit /b 1

:nofile
echo Drag one or more video files onto this file.
pause
exit /b 1
