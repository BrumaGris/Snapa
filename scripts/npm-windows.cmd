@echo off
setlocal
set "PATH=%ProgramFiles%\nodejs;%PATH%"
if not exist "%ProgramFiles%\nodejs\npm.cmd" (
  echo Node.js is not installed in the standard location.
  exit /b 1
)
pushd "%~dp0.."
call "%ProgramFiles%\nodejs\npm.cmd" %*
set "RESULT=%ERRORLEVEL%"
popd
exit /b %RESULT%
