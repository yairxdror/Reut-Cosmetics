FROM node:26-alpine

WORKDIR /app

COPY package*.json ./
# The npm download cache (~33MB) isn't needed once installed; dropping it in
# the same layer keeps it out of the image that's stored and started.
RUN npm ci && npm cache clean --force

COPY src ./src

ENV PORT=4001
EXPOSE 4001

CMD ["node", "src/index.js"]
