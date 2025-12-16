# Git Workflow for FreeTube Fork

## Repository Setup

- **Origin**: Your fork at `git@github.com:almonzer-fadl/FreeTube.git`
- **Upstream**: Original FreeTube at `git@github.com:FreeTubeApp/FreeTube.git`
- **Feature Branch**: `feature/ai-recommendations`

## Daily Workflow

### 1. Working on AI Recommendations Feature

```bash
# Make sure you're on your feature branch
git checkout feature/ai-recommendations

# Make changes, then commit
git add .
git commit -m "Add AI recommendations feature"

# Push to your fork
git push origin feature/ai-recommendations
```

### 2. Getting Updates from Upstream FreeTube

```bash
# Fetch latest changes from original FreeTube
git fetch upstream

# Switch to development branch
git checkout development

# Merge upstream changes
git merge upstream/development

# Push updated development to your fork
git push origin development

# Rebase your feature branch on top of latest development
git checkout feature/ai-recommendations
git rebase development
```

### 3. When Your Feature is Complete

```bash
# Option A: Merge feature into your development
git checkout development
git merge feature/ai-recommendations
git push origin development

# Option B: Keep it separate for easy upstream syncing
# Just keep working on feature/ai-recommendations branch
```

## Recommended Approach

Keep your AI recommendations in the `feature/ai-recommendations` branch. This way:
- Your `development` branch stays clean and matches upstream
- Easy to pull upstream updates without conflicts
- Your custom features are isolated and portable

## Handling Conflicts

If you get conflicts when rebasing:
```bash
# Fix conflicts in files
git add <fixed-files>
git rebase --continue

# Or abort if needed
git rebase --abort
```

## Quick Commands

```bash
# Check remotes
git remote -v

# Check current branch
git branch

# See what changed
git status
git diff

# Update from upstream
git fetch upstream && git merge upstream/development
```
