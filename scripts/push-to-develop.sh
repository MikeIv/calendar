#!/bin/bash

# Скрипт для автоматического пуша в develop с созданием PR в master
# Использование: npm run push:develop -- "commit message"
# Или напрямую: bash scripts/push-to-develop.sh "commit message"

set -e

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Получаем сообщение коммита из аргументов или используем дефолтное
# npm передает аргументы после --, поэтому берем первый аргумент
COMMIT_MSG="${1:-chore: auto commit before push}"

echo -e "${YELLOW}🚀 Начинаем процесс пуша в develop...${NC}"

# 0. Запускаем lint:fix перед коммитом
echo -e "${GREEN}🔍 Запуск lint:fix...${NC}"
npm run lint:fix

if [ $? -ne 0 ]; then
  echo -e "${RED}❌ Ошибки линтера обнаружены. Исправьте их перед пушем.${NC}"
  exit 1
fi

echo -e "${GREEN}✅ Линтер прошел успешно${NC}"

# 1. Проверяем, есть ли изменения для коммита
if [ -z "$(git status --porcelain)" ]; then
  echo -e "${YELLOW}⚠️  Нет изменений для коммита${NC}"
else
  echo -e "${GREEN}📝 Создаем коммит...${NC}"
  git add .
  git commit -m "$COMMIT_MSG"
  echo -e "${GREEN}✅ Коммит создан${NC}"
fi

# 2. Убеждаемся, что мы на ветке develop
CURRENT_BRANCH=$(git branch --show-current)
if [ "$CURRENT_BRANCH" != "develop" ]; then
  echo -e "${YELLOW}⚠️  Текущая ветка: $CURRENT_BRANCH. Переключаемся на develop...${NC}"
  git checkout develop
  if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Не удалось переключиться на develop${NC}"
    exit 1
  fi
fi

# 3. Пушим в develop
echo -e "${GREEN}📤 Пушим в develop...${NC}"
git push origin develop

if [ $? -ne 0 ]; then
  echo -e "${RED}❌ Ошибка при пуше в develop${NC}"
  exit 1
fi

echo -e "${GREEN}✅ Успешно запушено в develop${NC}"

# 4. Создаем Pull Request в master
echo -e "${YELLOW}🔄 Создаем Pull Request в master...${NC}"

# Проверяем наличие GitHub CLI
if command -v gh &> /dev/null; then
  # Используем GitHub CLI для создания PR
  PR_TITLE="Merge develop into master"
  PR_BODY="Автоматический PR из develop в master"
  
  # Проверяем, существует ли уже открытый PR
  EXISTING_PR=$(gh pr list --base master --head develop --json number --jq '.[0].number' 2>/dev/null || echo "")
  
  if [ -n "$EXISTING_PR" ] && [ "$EXISTING_PR" != "null" ]; then
    echo -e "${YELLOW}ℹ️  PR уже существует: #$EXISTING_PR${NC}"
    echo -e "${GREEN}🔗 Открываем существующий PR...${NC}"
    gh pr view "$EXISTING_PR" --web
  else
    echo -e "${GREEN}📝 Создаем новый PR...${NC}"
    gh pr create --base master --head develop --title "$PR_TITLE" --body "$PR_BODY"
    if [ $? -eq 0 ]; then
      echo -e "${GREEN}✅ PR успешно создан${NC}"
      gh pr view --web
    else
      echo -e "${RED}❌ Ошибка при создании PR${NC}"
      echo -e "${YELLOW}💡 Создайте PR вручную: https://github.com/MikeIv/calendar/compare/master...develop${NC}"
    fi
  fi
else
  echo -e "${YELLOW}⚠️  GitHub CLI (gh) не установлен${NC}"
  echo -e "${YELLOW}💡 Установите GitHub CLI или создайте PR вручную:${NC}"
  echo -e "${GREEN}   https://github.com/MikeIv/calendar/compare/master...develop${NC}"
  echo -e "${YELLOW}💡 Или установите: https://cli.github.com/${NC}"
fi

echo -e "${GREEN}🎉 Процесс завершен!${NC}"
