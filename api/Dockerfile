ARG PHP_VERSION=8.5
ARG FRANKENPHP_VERSION=1.14
ARG DEBIAN_VERSION=trixie

# The PHP runtime, its configuration and the user. The dev and prod stages start from it.
FROM dunglas/frankenphp:${FRANKENPHP_VERSION}-php${PHP_VERSION}-${DEBIAN_VERSION} AS app_base

LABEL org.opencontainers.image.vendor="CDV Ardennes"
LABEL org.opencontainers.image.version=""
LABEL org.opencontainers.image.revision=""
LABEL org.opencontainers.image.created=""
LABEL org.opencontainers.image.title="Sillage API"
LABEL org.opencontainers.image.source=https://github.com/CDV-Ardennes/Sillage
LABEL org.opencontainers.image.url=https://github.com/CDV-Ardennes/Sillage
LABEL org.opencontainers.image.licenses=AGPL-3.0-or-later
LABEL org.opencontainers.image.description="The API of Sillage, a sailing speed measurement app."

SHELL ["/bin/bash", "-euxo", "pipefail", "-c"]

ARG EXTERNAL_USER_ID=1000

RUN install-php-extensions \
        @composer \
        apcu \
        intl \
        opcache \
        pdo_pgsql \
        zip

COPY --chown=www-data:www-data .infra/docker/php/conf.d/app.ini /usr/local/etc/php/conf.d/app.ini
COPY --chown=www-data:www-data .infra/docker/php/Caddyfile /etc/caddy/Caddyfile
COPY --chown=www-data:www-data .infra/docker/php/docker-entrypoint /usr/local/bin/docker-entrypoint

# www-data takes the UID of the host user, so the files written in the mounted volume belong to that user in dev.
RUN chmod a+x /usr/local/bin/docker-entrypoint; \
    sed -i -r "s/(www-data:x:)([[:digit:]]+):([[:digit:]]+):/\1${EXTERNAL_USER_ID}:${EXTERNAL_USER_ID}:/g" /etc/passwd; \
    sed -i -r "s/(www-data:x:)([[:digit:]]+):/\1${EXTERNAL_USER_ID}:/g" /etc/group; \
    mkdir -p /var/run/php /app/var /var/www /data /config; \
    chown -R www-data:www-data /usr/local/etc/php /var/run/php /var/www /app /data /config

WORKDIR /app

ENTRYPOINT ["docker-entrypoint"]

CMD ["frankenphp", "run", "--config", "/etc/caddy/Caddyfile"]

EXPOSE 80
EXPOSE 443
EXPOSE 443/udp

# Dev: the code is mounted (compose.override.yaml), Xdebug and PCOV are available.
FROM app_base AS app_dev

ENV APP_ENV=dev
ENV XDEBUG_MODE=off

RUN cp "$PHP_INI_DIR/php.ini-development" "$PHP_INI_DIR/php.ini"; \
    install-php-extensions xdebug pcov

COPY --chown=www-data:www-data .infra/docker/php/conf.d/symfony.dev.ini /usr/local/etc/php/conf.d/symfony.ini

USER www-data

# Prod: the code and the dependencies are in the image.
FROM app_base AS app_prod

ENV APP_ENV=prod
ENV APP_DEBUG=0

RUN cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"

COPY --chown=www-data:www-data .infra/docker/php/conf.d/symfony.prod.ini /usr/local/etc/php/conf.d/symfony.ini

USER www-data

COPY --chown=www-data:www-data composer.json composer.lock symfony.lock ./
RUN composer install --prefer-dist --no-dev --no-autoloader --no-scripts --no-progress; \
    composer clear-cache

COPY --chown=www-data:www-data . ./

RUN mkdir -p var/cache var/log; \
    composer dump-autoload --optimize --no-dev --classmap-authoritative; \
    composer dump-env prod; \
    composer run-script --no-dev post-install-cmd; \
    php bin/console asset-map:compile; \
    chmod +x bin/console; \
    sync
