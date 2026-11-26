@echo off
setlocal
set "PATH=%ProgramFiles%\Git\cmd;%ProgramFiles%\GitHub CLI;%PATH%"
pushd "%~dp0.."
gh %*
set "RESULT=%ERRORLEVEL%"
popd
exit /b %RESULT%
