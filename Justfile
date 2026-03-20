run:
    npm run start:dev
login:
    node ./scripts/get-supabase-token.js
seed:
    node ./scripts/seed.js
reset: seed
    rm -rf migrations/*.ts
    npx supabase db reset
    npm run migration:generate -- migrations/init
    sleep 1
    npm run migration:run
    sleep 1
    npm run query