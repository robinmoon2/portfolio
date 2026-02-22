FROM nginx:stable-alpine

# Copy static site into nginx html directory
COPY . /usr/share/nginx/html

# Copy custom nginx config (listens on port 70)
COPY default.conf /etc/nginx/conf.d/default.conf

# Expose chosen HTTP port
EXPOSE 70

CMD ["nginx", "-g", "daemon off;"]
