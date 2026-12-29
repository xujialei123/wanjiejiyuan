location = /epoch { return 308 /epoch/; }
location ^~ /epoch/ {
    access_log off;
    client_max_body_size 2k;
    limit_req zone=epoch_requests burst=50 nodelay;
    limit_conn epoch_connections 20;
    limit_req_status 429;
    proxy_pass http://127.0.0.1:18627/;
    proxy_http_version 1.1;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header Host $http_host;
    proxy_set_header X-Forwarded-Proto https;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection $epoch_connection;
    proxy_set_header Authorization "";
    proxy_read_timeout 75s;
    proxy_connect_timeout 3s;
    proxy_buffering off;
    add_header X-Content-Type-Options nosniff always;
    add_header Referrer-Policy no-referrer always;
    add_header X-Frame-Options DENY always;
}
