@echo off
setlocal
set "PATH=%ProgramFiles%\Git\cmd;%LOCALAPPDATA%\Microsoft\WinGet\Links;%LOCALAPPDATA%\Microsoft\WinGet\Packages\Gitleaks.Gitleaks_Microsoft.Winget.Source_8wekyb3d8bbwe;%PATH%"
pushd "%~dp0.."
git %*
set "RESULT=%ERRORLEVEL%"
popd
exit /b %RESULT%
