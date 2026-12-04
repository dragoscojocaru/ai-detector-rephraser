FROM nginx:1.27-alpine
RUN apk add --no-cache gettext
COPY docker-entrypoint.sh /docker-entrypoint.sh
COPY http.conf.template /etc/nginx/templates/http.conf.template
COPY ssl.conf.template /etc/nginx/templates/ssl.conf.template
RUN rm -f /etc/nginx/conf.d/default.conf
ENTRYPOINT ["sh", "/docker-entrypoint.sh"]
