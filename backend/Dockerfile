FROM node:26-alpine AS base

WORKDIR /app

COPY package*.json ./

# Local development (docker-compose.yml asks for this stage): with nodemon,
# which restarts the server when a file in src/ changes.
FROM base AS dev

RUN npm ci

COPY src ./src

CMD ["npm", "run", "dev"]

# The live server. Must stay the last stage: `gcloud run deploy --source`
# builds the last one.
FROM base AS production

# Without the development tools. The npm download cache (~33MB) isn't needed
# once installed; dropping it in the same layer keeps it out of the image
# that's stored and started.
RUN npm ci --omit=dev && npm cache clean --force

COPY src ./src

ENV PORT=4001
EXPOSE 4001

CMD ["node", "src/index.js"]
