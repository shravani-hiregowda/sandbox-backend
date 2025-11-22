FROM python:3.11-slim

RUN useradd -m -s /bin/bash sandboxuser
RUN mkdir /sandbox && chown sandboxuser /sandbox

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

USER sandboxuser
WORKDIR /sandbox

ENTRYPOINT ["/entrypoint.sh"]
