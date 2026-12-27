@echo off
setlocal EnableExtensions EnableDelayedExpansion
title GoldCraft Shop - Push to GitHub
color 0E

cd /d "%~dp0"

echo ========================================================
echo   GOLDCRAFT MINECRAFT SHOP - AUTO PUSH TO GITHUB
echo ========================================================
echo.

:: 1) Verify Git is installed
where git >nul 2>&1
if errorlevel 1 (
    color 0C
    echo [ERROR] Git is not installed or not in PATH!
    echo Download Git here: https://git-scm.com/download/win
    echo.
    pause
    exit /b 1
)

:: 2) Initialize git repository if needed
if not exist ".git" (
    echo [1/5] Initializing new Git repository on branch 'main'...
    git init -b main
    if errorlevel 1 (
        git init
        git checkout -b main
    )
    echo.
) else (
    echo [1/5] Git repository already initialized.
)

:: Ensure branch is named main when no commits exist yet
git branch --show-current > "%TEMP%\gc_branch.txt" 2>nul
set /p CURRENT_BRANCH=<"%TEMP%\gc_branch.txt"
del "%TEMP%\gc_branch.txt" >nul 2>&1
if "%CURRENT_BRANCH%"=="" set "CURRENT_BRANCH=main"

:: 3) Configure Git user name/email if missing
git config user.name >nul 2>&1
if errorlevel 1 (
    set /p GIT_NAME="Enter your Git name (e.g. Steve): "
    if not "!GIT_NAME!"=="" git config user.name "!GIT_NAME!"
)
git config user.email >nul 2>&1
if errorlevel 1 (
    set /p GIT_EMAIL="Enter your Git email (GitHub email): "
    if not "!GIT_EMAIL!"=="" git config user.email "!GIT_EMAIL!"
)

:: 4) Configure GitHub remote URL
set "REMOTE_URL="
for /f "delims=" %%i in ('git remote get-url origin 2^>nul') do set "REMOTE_URL=%%i"

if "%REMOTE_URL%"=="" (
    echo.
    echo [2/5] No GitHub remote linked yet.
    echo Paste your empty GitHub repo URL, e.g.:
    echo   https://github.com/YOUR_NAME/goldcraft-shop.git
    echo.
    set /p REMOTE_URL="GitHub Repo URL: "
    if "!REMOTE_URL!"=="" (
        color 0C
        echo [ERROR] No repository URL entered. Cancelled.
        pause
        exit /b 1
    )
    git remote add origin "!REMOTE_URL!"
    if errorlevel 1 (
        color 0C
        echo [ERROR] Could not add remote origin.
        pause
        exit /b 1
    )
    echo Linked remote: !REMOTE_URL!
) else (
    echo [2/5] Linked GitHub remote: %REMOTE_URL%
    set /p CHANGE_URL="Press ENTER to keep it, or paste a new URL to change: "
    if not "!CHANGE_URL!"=="" (
        git remote set-url origin "!CHANGE_URL!"
        set "REMOTE_URL=!CHANGE_URL!"
        echo Updated remote to: !REMOTE_URL!
    )
)

:: Safety reminder: verify .env is not tracked
if exist ".env" (
    git check-ignore -q .env
    if errorlevel 1 (
        color 0C
        echo.
        echo [SECURITY WARNING] Your .env file is NOT ignored by .gitignore!
        echo Stopping so your RCON password is never leaked to GitHub.
        pause
        exit /b 1
    )
    echo [SAFE] .env detected and safely ignored by .gitignore.
)

echo.
echo [3/5] Staging project files...
git add -A
git status --short
echo.

:: Check if there are staged changes to commit
git diff --cached --quiet
if not errorlevel 1 (
    echo [INFO] No new changes to commit.
    echo Checking if branch needs pushing...
    git push -u origin %CURRENT_BRANCH%
    goto :done
)

:: 5) Commit & push
for /f "tokens=1-3 delims=/ " %%a in ("%date%") do set "TODAY=%%a-%%b-%%c"
set "DEFAULT_MSG=Update GoldCraft Minecraft Shop (%TODAY% %time:~0,5%)"
set /p COMMIT_MSG="[4/5] Commit message (press ENTER for default): "
if "!COMMIT_MSG!"=="" set "COMMIT_MSG=%DEFAULT_MSG%"

git commit -m "!COMMIT_MSG!"
if errorlevel 1 (
    color 0C
    echo [ERROR] Commit failed.
    pause
    exit /b 1
)

echo.
echo [5/5] Pushing to GitHub (%CURRENT_BRANCH%)...
git push -u origin %CURRENT_BRANCH%
if errorlevel 1 (
    color 0C
    echo.
    echo [ERROR] Push failed!
    echo Common fixes:
    echo   - Make sure you created the repo on GitHub and signed in (Git Credential Manager).
    echo   - If the GitHub repo already had a README/license, run:
    echo       git pull --rebase origin %CURRENT_BRANCH%
    echo     and then run this .bat again.
    echo.
    pause
    exit /b 1
)

:done
color 0A
echo.
echo ========================================================
echo   SUCCESS! Your GoldCraft Shop is on GitHub!
echo   Next step: Open https://railway.com -^> New Project
echo   -^> Deploy from GitHub Repo -^> Select this repo!
echo   Then set your MC_RCON_* env vars in Railway Variables.
echo ========================================================
echo.
pause
