FROM node:26.15.1-slim

ENV NODE_ENV=production

WORKDIR /opt/catalog/
COPY ./package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY ./tsconfig.json ./
COPY ./server/ ./server/
COPY ./assets/ ./assets/

# Default configuration
ENV PORT="3000"
ENV HOST="0.0.0.0"

EXPOSE 3000

# Files stay owned by root, the server only needs to read them.
# This is the user "node", Kubernetes needs a number to verify runAsNonRoot.
USER 1000:1000

# Run node directly, so it receives stop signals from the container runtime.
CMD ["node", "--import", "tsx", "./server/server.ts"]
