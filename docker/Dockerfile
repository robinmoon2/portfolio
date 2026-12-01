# Build context is the repository root:
#   docker build -f docker/Dockerfile .
FROM nginx:stable-alpine

# Copy the static site (src/) into the nginx html directory
COPY src/ /usr/share/nginx/html/

# Copy custom nginx config (listens on port 70)
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf

# Expose chosen HTTP port
EXPOSE 70

CMD ["nginx", "-g", "daemon off;"]
