# Splainer complete example

A complete, valid page that uses every block, diagram and chart type: how nginx and Tomcat each handle a request.

```json
{
  "schemaVersion": 1,
  "title": "nginx and Tomcat: how each one handles a request",
  "subtitle": "explainer · event loop and thread pool · defaults from the nginx and Tomcat 10.1 documentation",
  "inShort": "nginx gives each **connection** a small state object inside a few event-loop processes. Tomcat gives each **request in progress** a thread from a pool. That one difference explains what each server is good at, and why they are often used together.",
  "sections": [
    {
      "id": "big-picture",
      "title": "Two servers, two jobs",
      "lede": "Where each server sits, and which default limits it has.",
      "blocks": [
        {
          "type": "prose",
          "text": "A request to a Java web application usually meets two servers. **nginx** stands at the edge: it holds the client connections, serves files, and passes the other requests on. **Tomcat** runs the Java code: it turns each request into a call to a servlet.\n\nThe two servers answer one question in different ways: *what do you do with a connection while nothing happens on it?*"
        },
        {
          "type": "diagram",
          "diagram": "flow",
          "title": "The path of one request",
          "wide": true,
          "lanes": [
            {
              "id": "client",
              "label": "Client"
            },
            {
              "id": "edge",
              "label": "nginx"
            },
            {
              "id": "app",
              "label": "Tomcat"
            }
          ],
          "nodes": [
            {
              "id": "browser",
              "label": "Browser",
              "sub": "GET /app/orders",
              "lane": "client",
              "kind": "actor"
            },
            {
              "id": "listen",
              "label": "Listen socket",
              "sub": ":443",
              "lane": "edge",
              "kind": "gate"
            },
            {
              "id": "match",
              "label": "Match a location",
              "sub": "location /app/",
              "lane": "edge",
              "kind": "decision",
              "note": "The longest matching prefix wins, then regular expressions are tried in order."
            },
            {
              "id": "file",
              "label": "Serve the file",
              "sub": "sendfile()",
              "lane": "edge",
              "kind": "file",
              "tone": "ok",
              "note": "The kernel copies the file to the socket. No Java code runs."
            },
            {
              "id": "proxy",
              "label": "Proxy to upstream",
              "sub": "proxy_pass",
              "lane": "edge",
              "kind": "module",
              "tone": "info"
            },
            {
              "id": "connector",
              "label": "Connector",
              "sub": ":8080",
              "lane": "app",
              "kind": "gate"
            },
            {
              "id": "servlet",
              "label": "Servlet",
              "sub": "service()",
              "lane": "app",
              "kind": "module"
            },
            {
              "id": "db",
              "label": "Database",
              "sub": "JDBC",
              "lane": "app",
              "kind": "store"
            }
          ],
          "edges": [
            {
              "from": "browser",
              "to": "listen",
              "label": "TLS + HTTP"
            },
            {
              "from": "listen",
              "to": "match"
            },
            {
              "from": "match",
              "to": "file",
              "label": "a file"
            },
            {
              "from": "match",
              "to": "proxy",
              "label": "`/app/`"
            },
            {
              "from": "proxy",
              "to": "connector",
              "label": "HTTP/1.1"
            },
            {
              "from": "connector",
              "to": "servlet",
              "label": "a thread"
            },
            {
              "from": "servlet",
              "to": "db",
              "label": "blocks",
              "style": "dashed"
            }
          ],
          "legend": [
            {
              "label": "cheap path",
              "tone": "ok"
            },
            {
              "label": "where the request leaves nginx",
              "tone": "info"
            },
            {
              "label": "a call that blocks",
              "style": "dashed"
            }
          ],
          "takeaway": "nginx decides early. A file never reaches Tomcat; only requests that need Java code do."
        },
        {
          "type": "stats",
          "title": "Default limits",
          "source": "Defaults from the nginx core module reference and the Tomcat 10.1 HTTP Connector reference (see Sources).",
          "items": [
            {
              "label": "nginx worker_processes",
              "value": "1",
              "note": "`auto` sets one for each CPU core"
            },
            {
              "label": "nginx worker_connections",
              "value": "512",
              "note": "for each worker, upstream connections included"
            },
            {
              "label": "Tomcat maxThreads",
              "value": "200",
              "tone": "warn",
              "delta": "the request limit",
              "note": "requests in progress at one time"
            },
            {
              "label": "Tomcat maxConnections",
              "value": "8,192",
              "note": "open connections accepted"
            },
            {
              "label": "Tomcat acceptCount",
              "value": "100",
              "note": "operating-system queue after that"
            }
          ]
        },
        {
          "type": "takeaway",
          "text": "nginx counts **connections**. Tomcat counts **threads**. Read each limit with that in mind."
        }
      ]
    },
    {
      "id": "nginx-model",
      "title": "nginx: an event loop for each worker",
      "lede": "A few processes, each one in a loop that never waits for one client.",
      "blocks": [
        {
          "type": "prose",
          "text": "nginx starts one **master** process and a small, fixed number of **worker** processes. The master reads the configuration and looks after the workers. Each worker runs one loop: ask the kernel which sockets are ready, do a small piece of work for each one, ask again.\n\n- A connection is a small state object, not a thread.\n- No call in the loop is allowed to wait for one client.\n- Work that can block, such as a slow disk, can go to a thread pool."
        },
        {
          "type": "diagram",
          "diagram": "layers",
          "title": "The processes of nginx, and what they stand on",
          "layers": [
            {
              "id": "config",
              "label": "Configuration"
            },
            {
              "id": "procs",
              "label": "Processes"
            },
            {
              "id": "kernel",
              "label": "Kernel"
            }
          ],
          "nodes": [
            {
              "id": "conf",
              "label": "nginx.conf",
              "layer": "config",
              "size": 1,
              "note": "Read by the master at start and at each reload."
            },
            {
              "id": "master",
              "label": "master",
              "sub": "reads config",
              "layer": "procs",
              "size": 1
            },
            {
              "id": "worker-a",
              "label": "worker 1",
              "sub": "event loop",
              "layer": "procs",
              "size": 3,
              "tone": "info",
              "note": "Handles thousands of connections in one thread."
            },
            {
              "id": "worker-b",
              "label": "worker 2",
              "sub": "event loop",
              "layer": "procs",
              "size": 3,
              "tone": "info"
            },
            {
              "id": "cache",
              "label": "cache manager",
              "layer": "procs",
              "size": 1,
              "dashed": true,
              "note": "Runs only when a proxy cache is configured."
            },
            {
              "id": "epoll",
              "label": "epoll / kqueue",
              "layer": "kernel",
              "size": 2,
              "note": "Tells a worker which sockets are ready."
            },
            {
              "id": "sockets",
              "label": "sockets",
              "layer": "kernel",
              "size": 2
            },
            {
              "id": "pages",
              "label": "page cache",
              "layer": "kernel",
              "size": 1
            }
          ],
          "edges": [
            {
              "from": "conf",
              "to": "master"
            },
            {
              "from": "master",
              "to": "worker-a"
            },
            {
              "from": "master",
              "to": "worker-b"
            },
            {
              "from": "master",
              "to": "cache",
              "style": "dashed"
            },
            {
              "from": "worker-a",
              "to": "epoll",
              "weight": 3
            },
            {
              "from": "worker-b",
              "to": "epoll",
              "weight": 3
            },
            {
              "from": "epoll",
              "to": "sockets"
            },
            {
              "from": "worker-a",
              "to": "pages"
            }
          ],
          "legend": [
            {
              "label": "does the request work",
              "tone": "info"
            },
            {
              "label": "optional",
              "style": "dashed"
            }
          ],
          "takeaway": "The box height shows how much of the request work a part does. The workers do almost all of it."
        },
        {
          "type": "story",
          "diagram": "flow",
          "title": "One turn of a worker's loop",
          "wide": true,
          "stepper": "caption",
          "nodes": [
            {
              "id": "wait",
              "label": "Wait for events",
              "sub": "epoll_wait()",
              "kind": "queue"
            },
            {
              "id": "accept",
              "label": "Accept the connection",
              "kind": "gate"
            },
            {
              "id": "read",
              "label": "Read the request",
              "sub": "non-blocking read",
              "kind": "step"
            },
            {
              "id": "find",
              "label": "Pick the location",
              "kind": "decision"
            },
            {
              "id": "phases",
              "label": "Run the phases",
              "sub": "rewrite, access, ...",
              "kind": "module"
            },
            {
              "id": "content",
              "label": "Produce content",
              "kind": "module",
              "tone": "info"
            },
            {
              "id": "upstream",
              "label": "Ask the upstream",
              "sub": "proxy_pass",
              "kind": "external"
            },
            {
              "id": "write",
              "label": "Write the response",
              "sub": "sendfile() / writev()",
              "kind": "step"
            },
            {
              "id": "keep",
              "label": "Keep alive or close",
              "kind": "decision"
            }
          ],
          "edges": [
            {
              "from": "wait",
              "to": "accept"
            },
            {
              "from": "accept",
              "to": "read"
            },
            {
              "from": "read",
              "to": "find"
            },
            {
              "from": "find",
              "to": "phases"
            },
            {
              "from": "phases",
              "to": "content"
            },
            {
              "from": "content",
              "to": "upstream",
              "style": "dashed"
            },
            {
              "from": "upstream",
              "to": "write"
            },
            {
              "from": "content",
              "to": "write",
              "label": "a file"
            },
            {
              "from": "write",
              "to": "keep"
            },
            {
              "id": "again",
              "from": "keep",
              "to": "wait",
              "label": "next event"
            }
          ],
          "steps": [
            {
              "title": "The worker sleeps in one call",
              "what": "A worker waits in `epoll_wait()` until the kernel says which sockets are ready.",
              "why": "One sleeping call covers every idle connection. An idle connection costs memory, not a thread.",
              "focus": [
                "wait"
              ]
            },
            {
              "title": "A connection becomes a state object",
              "what": "The worker accepts the socket and reads the bytes that are there. If the request is not complete, the worker goes back to the loop.",
              "why": "A slow client cannot hold the worker.",
              "focus": [
                "accept",
                "read"
              ]
            },
            {
              "title": "The configuration picks the handler",
              "what": "nginx finds the `server` block and the `location`, then runs the request through fixed phases.",
              "focus": [
                "find",
                "phases"
              ]
            },
            {
              "title": "Content: a file or an upstream",
              "what": "The content phase makes the response.",
              "body": "There are two common results:\n\n- **A file.** The kernel sends it with `sendfile()`.\n- **An upstream.** nginx opens or reuses a connection to Tomcat and adds that socket to the same loop.",
              "focus": [
                "content",
                "upstream"
              ]
            },
            {
              "title": "Write without waiting",
              "what": "nginx writes as much as the socket takes. The remaining bytes wait for the next *writable* event.",
              "code": {
                "lang": "conf",
                "text": "sendfile on;\ntcp_nopush on;"
              },
              "focus": [
                "write"
              ]
            },
            {
              "title": "Back to the loop",
              "what": "A keep-alive connection stays open as an idle state object, and the worker takes the next event.",
              "focus": [
                "keep",
                "wait",
                "again"
              ]
            }
          ],
          "takeaway": "A worker never waits for one client. It moves each connection one step, then returns to the loop."
        },
        {
          "type": "copy",
          "label": "nginx.conf: files from disk, the application from Tomcat",
          "text": "worker_processes auto;\n\nevents {\n  worker_connections 1024;\n}\n\nhttp {\n  upstream app {\n    server 127.0.0.1:8080;\n    keepalive 32;\n  }\n\n  server {\n    listen 443 ssl;\n    server_name shop.example.com;\n\n    location /static/ {\n      root /srv/shop;\n    }\n\n    location /app/ {\n      proxy_pass http://app;\n      proxy_http_version 1.1;\n      proxy_set_header Connection \"\";\n      proxy_set_header X-Forwarded-For $remote_addr;\n    }\n  }\n}"
        },
        {
          "type": "details",
          "summary": "The request phases, in order",
          "hint": "11 phases",
          "text": "Each HTTP request passes through these phases. A module registers a handler for the phase it needs.\n\n1. `POST_READ`: the first phase after the request header is read\n2. `SERVER_REWRITE`: rewrite rules of the `server` block\n3. `FIND_CONFIG`: choose the `location`\n4. `REWRITE`: rewrite rules of the `location`\n5. `POST_REWRITE`: start again if the URI changed\n6. `PREACCESS`: limits on rate and on connections\n7. `ACCESS`: allow, deny, authentication\n8. `POST_ACCESS`: apply the result of the access phase\n9. `PRECONTENT`: `try_files` and mirrors\n10. `CONTENT`: make the response\n11. `LOG`: write the access log\n\n> The names come from the nginx development guide."
        }
      ]
    },
    {
      "id": "tomcat-model",
      "title": "Tomcat: a thread for each request",
      "lede": "A connector hands the socket to a pool thread; the thread runs your servlet to the end.",
      "blocks": [
        {
          "type": "prose",
          "text": "Tomcat has two halves. The **connector** (Coyote) speaks HTTP: it accepts sockets and parses requests. The **container** (Catalina) finds the servlet and calls it. With the default NIO connector, idle keep-alive connections wait on a selector and hold no thread. But a request **in progress** holds one thread until the servlet returns."
        },
        {
          "type": "story",
          "diagram": "flow",
          "title": "From socket to servlet",
          "stepper": "list",
          "direction": "down",
          "lanes": [
            {
              "id": "connector",
              "label": "Connector (Coyote)"
            },
            {
              "id": "container",
              "label": "Container (Catalina)"
            }
          ],
          "nodes": [
            {
              "id": "acceptor",
              "label": "Acceptor thread",
              "sub": "accept()",
              "lane": "connector",
              "kind": "gate"
            },
            {
              "id": "poller",
              "label": "Poller thread",
              "sub": "Selector",
              "lane": "connector",
              "kind": "queue"
            },
            {
              "id": "executor",
              "label": "Worker thread pool",
              "sub": "maxThreads=200",
              "lane": "connector",
              "kind": "queue",
              "tone": "warn",
              "note": "The limit of this design: one thread for each request that is in progress."
            },
            {
              "id": "processor",
              "label": "Http11Processor",
              "sub": "parse HTTP",
              "lane": "connector",
              "kind": "module"
            },
            {
              "id": "adapter",
              "label": "CoyoteAdapter",
              "sub": "bytes to objects",
              "lane": "connector",
              "kind": "module"
            },
            {
              "id": "engine",
              "label": "Engine",
              "lane": "container",
              "kind": "module"
            },
            {
              "id": "host",
              "label": "Host",
              "sub": "shop.example.com",
              "lane": "container",
              "kind": "module"
            },
            {
              "id": "context",
              "label": "Context",
              "sub": "/app",
              "lane": "container",
              "kind": "module"
            },
            {
              "id": "wrapper",
              "label": "Wrapper",
              "sub": "one servlet",
              "lane": "container",
              "kind": "module"
            },
            {
              "id": "filters",
              "label": "Filter chain",
              "lane": "container",
              "kind": "step"
            },
            {
              "id": "servlet",
              "label": "Servlet",
              "sub": "service()",
              "lane": "container",
              "kind": "module",
              "tone": "info",
              "note": "Your code. It runs on the pool thread until it returns."
            }
          ],
          "edges": [
            {
              "from": "acceptor",
              "to": "poller"
            },
            {
              "from": "poller",
              "to": "executor"
            },
            {
              "from": "executor",
              "to": "processor"
            },
            {
              "from": "processor",
              "to": "adapter"
            },
            {
              "from": "adapter",
              "to": "engine"
            },
            {
              "from": "engine",
              "to": "host"
            },
            {
              "from": "host",
              "to": "context"
            },
            {
              "from": "context",
              "to": "wrapper"
            },
            {
              "from": "wrapper",
              "to": "filters"
            },
            {
              "from": "filters",
              "to": "servlet"
            }
          ],
          "levels": {
            "simple": [
              {
                "title": "The connector takes the socket",
                "what": "An acceptor thread accepts the connection. A poller thread waits until the socket has data. Then a pool thread takes the request.",
                "why": "This is the only part of Tomcat that works like nginx: many sockets, few threads.",
                "focus": [
                  "executor",
                  "acceptor",
                  "poller"
                ]
              },
              {
                "title": "Bytes become objects",
                "what": "The pool thread parses the HTTP request and makes the `Request` and `Response` objects.",
                "focus": [
                  "processor",
                  "adapter"
                ]
              },
              {
                "title": "The container finds your servlet",
                "what": "The request goes down the containers: engine, host, context, wrapper. Filters run, then the servlet.",
                "why": "The same pool thread does all of this. It is not free again until the servlet returns.",
                "focus": [
                  "servlet",
                  "engine",
                  "host",
                  "context",
                  "wrapper",
                  "filters"
                ]
              }
            ],
            "detailed": [
              {
                "title": "Acceptor: take the connection",
                "what": "One thread calls `accept()` in a loop and gives each new socket to the poller.",
                "focus": [
                  "acceptor"
                ]
              },
              {
                "title": "Poller: wait for data",
                "what": "The poller keeps idle sockets in a `Selector`. A socket with data becomes a task for the pool.",
                "focus": [
                  "poller"
                ]
              },
              {
                "title": "Executor: one thread for each request",
                "what": "A pool thread takes the task. If all `maxThreads` are busy, the task waits.",
                "why": "This is where a slow servlet becomes a queue.",
                "focus": [
                  "executor"
                ]
              },
              {
                "title": "Http11Processor: parse",
                "what": "The thread reads the request line and the headers.",
                "focus": [
                  "processor"
                ]
              },
              {
                "title": "CoyoteAdapter: cross to the container",
                "what": "The adapter fills the servlet `Request` and finds the host and the context for the URI.",
                "focus": [
                  "adapter"
                ]
              },
              {
                "title": "Engine",
                "what": "The engine is the top container. Its valves run first, for example the access log.",
                "focus": [
                  "engine"
                ]
              },
              {
                "title": "Host",
                "what": "The host is one virtual host, chosen by the `Host` header.",
                "focus": [
                  "host"
                ]
              },
              {
                "title": "Context",
                "what": "The context is one web application, chosen by the longest matching path.",
                "focus": [
                  "context"
                ]
              },
              {
                "title": "Wrapper",
                "what": "The wrapper holds one servlet and its configuration.",
                "focus": [
                  "wrapper"
                ]
              },
              {
                "title": "Filter chain",
                "what": "Each filter calls the next one. The last call reaches the servlet.",
                "focus": [
                  "filters"
                ]
              },
              {
                "title": "Servlet",
                "what": "`service()` runs your code. When it returns, the response is complete and the thread goes back to the pool.",
                "focus": [
                  "servlet"
                ]
              }
            ]
          },
          "takeaway": "Many small objects, one thread. The cost of a request is the time that thread is held."
        },
        {
          "type": "diagram",
          "diagram": "tree",
          "title": "The parts of a running Tomcat, by number of parts",
          "unit": "parts",
          "root": {
            "label": "Server",
            "children": [
              {
                "label": "Service Catalina",
                "children": [
                  {
                    "id": "tree-connector",
                    "label": "Connector",
                    "sub": "HTTP/1.1 :8080",
                    "tone": "info",
                    "children": [
                      {
                        "label": "Acceptor"
                      },
                      {
                        "label": "Poller"
                      },
                      {
                        "label": "Executor",
                        "note": "Up to maxThreads worker threads."
                      },
                      {
                        "label": "Http11Processor"
                      },
                      {
                        "label": "CoyoteAdapter"
                      }
                    ]
                  },
                  {
                    "label": "Engine",
                    "children": [
                      {
                        "label": "Realm"
                      },
                      {
                        "label": "AccessLogValve"
                      },
                      {
                        "label": "Host",
                        "sub": "shop.example.com",
                        "children": [
                          {
                            "label": "Context /app",
                            "children": [
                              {
                                "label": "OrdersServlet"
                              },
                              {
                                "label": "CartServlet"
                              },
                              {
                                "label": "default servlet",
                                "note": "Serves the files of the application."
                              },
                              {
                                "label": "JSP servlet"
                              },
                              {
                                "label": "Filter chain"
                              },
                              {
                                "label": "Session manager"
                              }
                            ]
                          },
                          {
                            "label": "Context /docs",
                            "children": [
                              {
                                "label": "default servlet"
                              }
                            ]
                          }
                        ]
                      }
                    ]
                  }
                ]
              },
              {
                "label": "Global resources",
                "children": [
                  {
                    "label": "DataSource",
                    "note": "The database connection pool."
                  }
                ]
              }
            ]
          },
          "takeaway": "Most of Tomcat is the container tree under one engine. The connector, which decides how many requests run, is a small part."
        },
        {
          "type": "story",
          "diagram": "code",
          "title": "What the pool thread does in your servlet",
          "code": {
            "text": "@WebServlet(\"/orders\")\npublic class OrdersServlet extends HttpServlet {\n  @Override\n  protected void doGet(HttpServletRequest req, HttpServletResponse resp)\n      throws IOException {\n    String customer = req.getParameter(\"customer\");\n    try (Connection c = pool.getConnection();\n         PreparedStatement q = c.prepareStatement(SQL)) {\n      q.setString(1, customer);\n      ResultSet rows = q.executeQuery();\n      resp.setContentType(\"application/json\");\n      writeJson(resp.getWriter(), rows);\n    } catch (SQLException e) {\n      resp.sendError(500);\n    }\n  }\n}",
            "lang": "java",
            "file": "OrdersServlet.java",
            "start": 1,
            "highlight": "10"
          },
          "steps": [
            {
              "title": "Tomcat calls doGet on a pool thread",
              "what": "The thread that parsed the request now runs your method.",
              "lines": "3-5"
            },
            {
              "title": "Reading a parameter is cheap",
              "what": "The request is in memory. This line does not wait.",
              "lines": "6"
            },
            {
              "title": "Borrowing a connection can wait",
              "what": "If the database pool is empty, the thread waits here.",
              "why": "Two pools are now in a line: Tomcat threads and database connections.",
              "lines": "7-8"
            },
            {
              "title": "The query blocks the thread",
              "what": "The thread does nothing until the database answers. Tomcat cannot use it for another request.",
              "why": "This wait, multiplied by the number of requests, is what uses up `maxThreads`.",
              "lines": "9-10"
            },
            {
              "title": "Write the response",
              "what": "The thread writes the JSON to the response buffer.",
              "lines": "11-12"
            },
            {
              "title": "An error ends the request too",
              "what": "The thread returns to the pool in each case, when `doGet` returns.",
              "lines": "13-15"
            }
          ],
          "takeaway": "Line 10 is the important line: the thread is held for as long as the database takes."
        }
      ]
    },
    {
      "id": "under-load",
      "title": "One request, timed and counted",
      "lede": "The same request as messages, as time, and as load. The numbers are illustrative.",
      "blocks": [
        {
          "type": "diagram",
          "diagram": "sequence",
          "title": "GET /app/orders through both servers",
          "wide": true,
          "lanes": [
            {
              "id": "browser",
              "label": "Browser"
            },
            {
              "id": "nginx",
              "label": "nginx",
              "tone": "info"
            },
            {
              "id": "tomcat",
              "label": "Tomcat"
            },
            {
              "id": "database",
              "label": "Database"
            }
          ],
          "messages": [
            {
              "from": "browser",
              "to": "nginx",
              "label": "`GET /app/orders`"
            },
            {
              "from": "nginx",
              "to": "nginx",
              "label": "match `location /app/`"
            },
            {
              "from": "nginx",
              "to": "tomcat",
              "label": "`GET /app/orders`",
              "note": "adds `X-Forwarded-For`"
            },
            {
              "from": "tomcat",
              "to": "tomcat",
              "label": "filters, then `doGet()`"
            },
            {
              "from": "tomcat",
              "to": "database",
              "label": "`SELECT ...`",
              "tone": "warn",
              "note": "the thread waits"
            },
            {
              "from": "database",
              "to": "tomcat",
              "label": "rows",
              "style": "dashed"
            },
            {
              "from": "tomcat",
              "to": "nginx",
              "label": "`200` + JSON",
              "style": "dashed"
            },
            {
              "from": "nginx",
              "to": "browser",
              "label": "`200` + JSON",
              "style": "dashed",
              "note": "gzip, keep-alive"
            }
          ],
          "legend": [
            {
              "label": "request",
              "style": "solid"
            },
            {
              "label": "response",
              "style": "dashed"
            },
            {
              "label": "a thread waits",
              "tone": "warn",
              "style": "solid"
            }
          ]
        },
        {
          "type": "diagram",
          "diagram": "timeline",
          "title": "Where the time goes (illustrative timings)",
          "unit": "ms",
          "wide": true,
          "spans": [
            {
              "id": "total",
              "label": "Whole request",
              "start": 0,
              "end": 120
            },
            {
              "id": "nginx-in",
              "label": "nginx: read and match",
              "start": 0,
              "end": 2,
              "parent": "total"
            },
            {
              "id": "proxied",
              "label": "nginx: wait for upstream",
              "start": 2,
              "end": 116,
              "parent": "total",
              "tone": "info",
              "note": "nginx holds a state object here, not a thread."
            },
            {
              "id": "queued",
              "label": "Tomcat: wait for a thread",
              "start": 3,
              "end": 9,
              "parent": "proxied",
              "tone": "warn"
            },
            {
              "id": "pipeline",
              "label": "Tomcat: pipeline and filters",
              "start": 9,
              "end": 14,
              "parent": "proxied"
            },
            {
              "id": "do-get",
              "label": "Servlet: doGet",
              "start": 14,
              "end": 112,
              "parent": "proxied"
            },
            {
              "id": "query",
              "label": "Database query",
              "start": 20,
              "end": 95,
              "parent": "do-get",
              "tone": "bad",
              "note": "The pool thread is blocked for all of this time."
            },
            {
              "id": "render",
              "label": "Write JSON",
              "start": 95,
              "end": 112,
              "parent": "do-get"
            },
            {
              "id": "nginx-out",
              "label": "nginx: send to client",
              "start": 116,
              "duration": 4,
              "parent": "total"
            }
          ],
          "marks": [
            {
              "at": 9,
              "label": "thread taken"
            },
            {
              "at": 112,
              "label": "thread free"
            }
          ],
          "takeaway": "Tomcat holds one thread from 9 ms to 112 ms. nginx holds no thread at all for this request."
        },
        {
          "type": "chart",
          "chart": "donut",
          "title": "Share of the 120 ms",
          "unit": "ms",
          "total": "one request",
          "illustrative": true,
          "slices": [
            {
              "label": "Database query",
              "value": 75
            },
            {
              "label": "Servlet code and JSON",
              "value": 23
            },
            {
              "label": "Tomcat: wait, pipeline",
              "value": 11
            },
            {
              "label": "nginx",
              "value": 6
            },
            {
              "label": "Network to the client",
              "value": 5
            }
          ]
        },
        {
          "type": "chart",
          "chart": "line",
          "title": "Busy threads as slow requests arrive",
          "illustrative": true,
          "source": "The shape follows from maxThreads=200 and four nginx workers.",
          "x": [
            50,
            100,
            150,
            200,
            250,
            300,
            400
          ],
          "series": [
            {
              "label": "Tomcat request threads",
              "values": [
                50,
                100,
                150,
                200,
                200,
                200,
                200
              ]
            },
            {
              "label": "nginx worker processes",
              "values": [
                4,
                4,
                4,
                4,
                4,
                4,
                4
              ]
            }
          ],
          "takeaway": "The x axis is the number of slow requests in progress. Tomcat stops at 200 threads; nginx does not change."
        },
        {
          "type": "chart",
          "chart": "line",
          "area": true,
          "title": "Requests that wait for a Tomcat thread",
          "illustrative": true,
          "x": [
            50,
            100,
            150,
            200,
            250,
            300,
            400
          ],
          "series": [
            {
              "label": "Waiting requests",
              "values": [
                0,
                0,
                0,
                0,
                50,
                100,
                200
              ]
            }
          ]
        },
        {
          "type": "chart",
          "chart": "bar",
          "title": "Response time by percentile",
          "unit": "ms",
          "illustrative": true,
          "categories": [
            "p50",
            "p95",
            "p99"
          ],
          "series": [
            {
              "label": "Static file from nginx",
              "values": [
                1,
                3,
                6
              ]
            },
            {
              "label": "Servlet page through both",
              "values": [
                45,
                120,
                310
              ]
            }
          ]
        },
        {
          "type": "chart",
          "chart": "bar",
          "stacked": true,
          "title": "Time for each request type, by where it is spent",
          "unit": "ms",
          "illustrative": true,
          "categories": [
            "Static file",
            "Cached API reply",
            "Database page"
          ],
          "series": [
            {
              "label": "nginx",
              "values": [
                1,
                2,
                6
              ]
            },
            {
              "label": "Tomcat",
              "values": [
                0,
                8,
                37
              ]
            },
            {
              "label": "Database",
              "values": [
                0,
                0,
                75
              ]
            }
          ],
          "takeaway": "nginx costs about the same for each request. The work behind it makes the difference."
        },
        {
          "type": "table",
          "title": "The two models side by side",
          "wide": true,
          "columns": [
            "Question",
            "nginx",
            "Tomcat"
          ],
          "rows": [
            {
              "label": "Unit of work",
              "cells": [
                "an event on a connection",
                "a request on a thread"
              ]
            },
            {
              "label": "Concurrency",
              "cells": [
                "a few processes, each with an event loop",
                "a pool of threads, 200 by default"
              ]
            },
            {
              "label": "Idle keep-alive connection",
              "cells": [
                {
                  "text": "a state object",
                  "tone": "ok"
                },
                {
                  "text": "a socket on the poller (NIO)",
                  "tone": "ok"
                }
              ]
            },
            {
              "label": "Slow request",
              "cells": [
                {
                  "text": "a state object",
                  "tone": "ok"
                },
                {
                  "text": "one thread held",
                  "tone": "warn"
                }
              ]
            },
            {
              "label": "Code that blocks",
              "cells": [
                {
                  "text": "stops the worker for all its clients",
                  "tone": "bad"
                },
                {
                  "text": "normal: the servlet API expects it",
                  "tone": "ok"
                }
              ]
            },
            {
              "label": "Static files",
              "cells": [
                {
                  "text": "`sendfile()`, the main strength",
                  "tone": "ok"
                },
                "the default servlet, sufficient"
              ]
            },
            {
              "label": "Runs Java applications",
              "cells": [
                {
                  "text": "no",
                  "tone": "bad"
                },
                {
                  "text": "yes, this is its job",
                  "tone": "ok"
                }
              ]
            },
            {
              "label": "Configuration",
              "cells": [
                "`nginx.conf`",
                "`server.xml`, `web.xml`"
              ]
            }
          ]
        }
      ]
    },
    {
      "id": "together",
      "title": "Using both: nginx in front of Tomcat",
      "lede": "Each server does the part it is good at.",
      "blocks": [
        {
          "type": "beforeAfter",
          "title": "What changes when nginx goes in front",
          "before": {
            "title": "Tomcat faces the internet",
            "points": [
              "Each slow client holds a Tomcat thread while it reads the response.",
              "Tomcat does the TLS work.",
              "Tomcat serves each image and script.",
              "Port `8080` is public."
            ]
          },
          "after": {
            "title": "nginx faces the internet",
            "points": [
              "nginx buffers the response, so the thread is free as soon as the servlet returns.",
              "nginx does the TLS work.",
              "nginx serves the files; Tomcat sees only `/app/`.",
              "Tomcat listens on `127.0.0.1` only."
            ]
          }
        },
        {
          "type": "diagram",
          "diagram": "flow",
          "title": "The change, in one picture",
          "nodes": [
            {
              "id": "client",
              "label": "Browser",
              "kind": "actor"
            },
            {
              "id": "public-port",
              "label": "Public port 8080",
              "kind": "external",
              "change": "removed"
            },
            {
              "id": "edge",
              "label": "nginx",
              "sub": ":443",
              "kind": "gate",
              "change": "added"
            },
            {
              "id": "files",
              "label": "Static files",
              "sub": "/srv/shop",
              "kind": "file",
              "change": "added"
            },
            {
              "id": "tomcat",
              "label": "Tomcat",
              "sub": "127.0.0.1:8080",
              "kind": "module",
              "change": "changed",
              "note": "Now bound to the loopback address."
            },
            {
              "id": "servlets",
              "label": "Servlets",
              "kind": "module"
            },
            {
              "id": "store",
              "label": "Database",
              "kind": "store"
            }
          ],
          "edges": [
            {
              "from": "client",
              "to": "public-port"
            },
            {
              "from": "public-port",
              "to": "tomcat"
            },
            {
              "from": "client",
              "to": "edge"
            },
            {
              "from": "edge",
              "to": "files"
            },
            {
              "from": "edge",
              "to": "tomcat",
              "label": "`proxy_pass`"
            },
            {
              "from": "tomcat",
              "to": "servlets"
            },
            {
              "from": "servlets",
              "to": "store"
            }
          ]
        },
        {
          "type": "alts",
          "cols": true,
          "items": [
            {
              "title": "Form 1: proxy all requests",
              "text": "nginx passes each request to Tomcat. It still does TLS, buffering and keep-alive.\n\nUse this when the application serves its own files and you cannot split the paths.",
              "copy": {
                "label": "location block",
                "text": "location / {\n  proxy_pass http://127.0.0.1:8080;\n}"
              }
            },
            {
              "title": "Form 2: files from nginx, the application from Tomcat",
              "text": "nginx serves `/static/` from disk and passes only `/app/` to Tomcat.\n\nUse this when the files are on the nginx host. It keeps the most threads free.",
              "copy": {
                "label": "location blocks",
                "text": "location /static/ {\n  root /srv/shop;\n}\nlocation /app/ {\n  proxy_pass http://127.0.0.1:8080;\n}"
              }
            }
          ]
        },
        {
          "type": "diagram",
          "diagram": "matrix",
          "title": "Which part uses which",
          "order": "auto",
          "nodes": [
            {
              "id": "browser",
              "label": "browser",
              "group": "client"
            },
            {
              "id": "server-block",
              "label": "server block",
              "group": "nginx"
            },
            {
              "id": "location",
              "label": "location",
              "group": "nginx"
            },
            {
              "id": "static-root",
              "label": "static files",
              "group": "nginx"
            },
            {
              "id": "upstream",
              "label": "upstream",
              "group": "nginx"
            },
            {
              "id": "connector",
              "label": "connector",
              "group": "tomcat"
            },
            {
              "id": "executor",
              "label": "executor",
              "group": "tomcat"
            },
            {
              "id": "pipeline",
              "label": "valve pipeline",
              "group": "tomcat"
            },
            {
              "id": "servlet",
              "label": "servlet",
              "group": "tomcat",
              "note": "Can answer with an `X-Accel-Redirect` header, which hands the file back to an nginx location."
            },
            {
              "id": "db-pool",
              "label": "connection pool",
              "group": "data"
            },
            {
              "id": "database",
              "label": "database",
              "group": "data"
            }
          ],
          "edges": [
            {
              "from": "browser",
              "to": "server-block"
            },
            {
              "from": "server-block",
              "to": "location"
            },
            {
              "from": "location",
              "to": "static-root"
            },
            {
              "from": "location",
              "to": "upstream"
            },
            {
              "from": "upstream",
              "to": "connector"
            },
            {
              "from": "connector",
              "to": "executor"
            },
            {
              "from": "executor",
              "to": "pipeline"
            },
            {
              "from": "pipeline",
              "to": "servlet"
            },
            {
              "from": "servlet",
              "to": "db-pool"
            },
            {
              "from": "db-pool",
              "to": "database"
            },
            {
              "from": "servlet",
              "to": "location",
              "label": "X-Accel-Redirect"
            }
          ],
          "takeaway": "The calls go one way, down the list. The one exception is `X-Accel-Redirect`: a servlet that hands a file back to nginx closes a loop."
        },
        {
          "type": "diagram",
          "diagram": "graph",
          "title": "The neighbourhoods of the two servers",
          "wide": true,
          "groups": [
            {
              "id": "nginx",
              "label": "nginx",
              "info": "A few processes. All of them use the kernel's event interface."
            },
            {
              "id": "tomcat",
              "label": "Tomcat",
              "info": "One Java process. The **executor** is the part that limits it."
            },
            {
              "id": "os",
              "label": "Operating system",
              "info": "Both servers stand on the same sockets and files."
            }
          ],
          "nodes": [
            {
              "id": "g-master",
              "label": "master",
              "group": "nginx",
              "size": 1,
              "note": "Reads the configuration and starts the workers."
            },
            {
              "id": "g-worker",
              "label": "worker",
              "group": "nginx",
              "size": 4,
              "tone": "info",
              "note": "One event loop. Holds each client connection as a state object."
            },
            {
              "id": "g-conf",
              "label": "nginx.conf",
              "group": "nginx",
              "size": 1
            },
            {
              "id": "g-upstream",
              "label": "upstream",
              "group": "nginx",
              "size": 2,
              "note": "Keeps idle connections to Tomcat open for the next request."
            },
            {
              "id": "g-epoll",
              "label": "epoll",
              "group": "os",
              "size": 3,
              "note": "The kernel's list of ready sockets."
            },
            {
              "id": "g-sockets",
              "label": "sockets",
              "group": "os",
              "size": 3
            },
            {
              "id": "g-files",
              "label": "files",
              "group": "os",
              "size": 2
            },
            {
              "id": "g-acceptor",
              "label": "acceptor",
              "group": "tomcat",
              "size": 1
            },
            {
              "id": "g-poller",
              "label": "poller",
              "group": "tomcat",
              "size": 2,
              "note": "Holds the idle keep-alive sockets without a thread for each one."
            },
            {
              "id": "g-executor",
              "label": "executor",
              "group": "tomcat",
              "size": 4,
              "tone": "warn",
              "note": "The thread pool. `maxThreads` is its size."
            },
            {
              "id": "g-container",
              "label": "container",
              "group": "tomcat",
              "size": 3
            },
            {
              "id": "g-servlet",
              "label": "servlet",
              "group": "tomcat",
              "size": 3
            }
          ],
          "edges": [
            {
              "from": "g-conf",
              "to": "g-master",
              "label": "read by"
            },
            {
              "from": "g-master",
              "to": "g-worker",
              "label": "starts"
            },
            {
              "from": "g-worker",
              "to": "g-epoll",
              "label": "waits on"
            },
            {
              "from": "g-worker",
              "to": "g-upstream",
              "label": "proxies through"
            },
            {
              "from": "g-worker",
              "to": "g-files",
              "label": "sendfile"
            },
            {
              "from": "g-epoll",
              "to": "g-sockets",
              "label": "watches"
            },
            {
              "from": "g-upstream",
              "to": "g-acceptor",
              "label": "connects to"
            },
            {
              "from": "g-acceptor",
              "to": "g-poller",
              "label": "hands socket"
            },
            {
              "from": "g-poller",
              "to": "g-sockets",
              "label": "selects on"
            },
            {
              "from": "g-poller",
              "to": "g-executor",
              "label": "submits task"
            },
            {
              "from": "g-executor",
              "to": "g-container",
              "label": "runs"
            },
            {
              "from": "g-container",
              "to": "g-servlet",
              "label": "calls"
            }
          ]
        },
        {
          "type": "grid",
          "title": "Which setting limits what",
          "cells": [
            {
              "title": "worker_processes",
              "tag": "nginx",
              "text": "The number of event loops. Use `auto`: one for each CPU core.",
              "tone": "ok"
            },
            {
              "title": "worker_connections",
              "tag": "nginx",
              "text": "The connections of **one** worker, client and upstream together. A proxied request uses two.",
              "tone": "warn"
            },
            {
              "title": "keepalive in upstream",
              "tag": "nginx",
              "text": "The idle connections to Tomcat that nginx keeps open. Without it, each request opens a new one.",
              "tone": "info"
            },
            {
              "title": "maxThreads",
              "tag": "Tomcat",
              "text": "The requests in progress at one time. This is the first limit that a slow servlet reaches.",
              "tone": "bad"
            },
            {
              "title": "maxConnections",
              "tag": "Tomcat",
              "text": "The open connections that Tomcat accepts. Idle ones are cheap with NIO.",
              "tone": "ok"
            },
            {
              "title": "acceptCount",
              "tag": "Tomcat",
              "text": "The operating-system queue after `maxConnections`. When it is full, connections are refused.",
              "tone": "warn"
            }
          ]
        },
        {
          "type": "takeaway",
          "text": "Put nginx in front for connections, TLS and files. Keep Tomcat threads for the work that only Java code can do. For how a worker does this, go back to [the event loop](#nginx-model)."
        }
      ]
    },
    {
      "id": "reference",
      "title": "Terms and sources",
      "lede": "The words this page uses, and the passages it depends on.",
      "blocks": [
        {
          "type": "glossary",
          "terms": [
            {
              "term": "event loop",
              "definition": "A loop that asks the kernel which sockets are ready and does a small piece of work for each one.",
              "source": "nginx: a worker process"
            },
            {
              "term": "worker process",
              "definition": "An nginx process that handles requests. It runs one event loop.",
              "source": "nginx beginner's guide"
            },
            {
              "term": "upstream",
              "definition": "A server that nginx passes requests to. Here it is Tomcat."
            },
            {
              "term": "connector",
              "definition": "The part of Tomcat that accepts connections and parses HTTP. Its name in the code is Coyote.",
              "source": "Tomcat: server.xml"
            },
            {
              "term": "container",
              "definition": "A Tomcat part that holds other parts and handles requests for them: engine, host, context, wrapper."
            },
            {
              "term": "servlet",
              "definition": "A Java class that Tomcat calls with a request and a response."
            },
            {
              "term": "keep-alive",
              "definition": "A connection that stays open after a response, for the next request."
            }
          ]
        },
        {
          "type": "sources",
          "items": [
            {
              "quote": "nginx has one master process and several worker processes. The main purpose of the master process is to read and evaluate configuration, and maintain worker processes. Worker processes do actual processing of requests. nginx employs event-based model and OS-dependent mechanisms to efficiently distribute requests among worker processes.",
              "title": "nginx: Beginner's Guide",
              "href": "https://nginx.org/en/docs/beginners_guide.html",
              "note": "The process model in section 2."
            },
            {
              "quote": "Sets the maximum number of simultaneous connections that can be opened by a worker process. It should be kept in mind that this number includes all connections (e.g. connections with proxied servers, among others), not only connections with clients.",
              "title": "nginx: core functionality, worker_connections",
              "href": "https://nginx.org/en/docs/ngx_core_module.html#worker_connections",
              "note": "Default: `worker_connections 512`. Default of `worker_processes`: 1."
            },
            {
              "quote": "Each incoming, non-asynchronous request requires a thread for the duration of that request. If more simultaneous requests are received than can be handled by the currently available request processing threads, additional threads will be created up to the configured maximum (the value of the maxThreads attribute).",
              "title": "Apache Tomcat 10.1: The HTTP Connector",
              "href": "https://tomcat.apache.org/tomcat-10.1-doc/config/http.html",
              "note": "The sentence that section 3 depends on."
            },
            {
              "quote": "The maximum number of request processing threads to be created by this Connector, which therefore determines the maximum number of simultaneous requests that can be handled. If not specified, this attribute is set to 200.",
              "title": "Apache Tomcat 10.1: The HTTP Connector, maxThreads",
              "href": "https://tomcat.apache.org/tomcat-10.1-doc/config/http.html",
              "note": "On the same page: `maxConnections` defaults to 8192 and `acceptCount` to 100."
            }
          ]
        }
      ]
    }
  ]
}
```
