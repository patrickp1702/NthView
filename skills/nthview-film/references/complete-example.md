# Film complete example

The nginx and Tomcat film, "Two servers, one request": every field of the schema, valid as written, and the exact data in `examples/example.html`.

```json
{
 "schemaVersion": 1,
 "title": "Two servers, one request",
 "subtitle": "How nginx and Tomcat each treat it",
 "lang": "en",
 "narrator": {
  "voice": "female"
 },
 "components": [
  {
   "id": "client",
   "label": "client",
   "color": "grey"
  },
  {
   "id": "nginx",
   "label": "nginx",
   "color": "green"
  },
  {
   "id": "config",
   "label": "nginx.conf",
   "color": "teal"
  },
  {
   "id": "jvm",
   "label": "the JVM",
   "color": "grey"
  },
  {
   "id": "connector",
   "label": "Tomcat connector",
   "color": "cyan"
  },
  {
   "id": "thread",
   "label": "worker thread",
   "color": "amber"
  },
  {
   "id": "engine",
   "label": "Engine and Host",
   "color": "blue"
  },
  {
   "id": "context",
   "label": "Context",
   "color": "pink"
  },
  {
   "id": "filters",
   "label": "filters",
   "color": "orange"
  },
  {
   "id": "servlet",
   "label": "servlet",
   "color": "violet"
  },
  {
   "id": "database",
   "label": "database",
   "color": "white"
  },
  {
   "id": "disk",
   "label": "files on disk",
   "color": "white"
  }
 ],
 "breadcrumb": [
  "client",
  "nginx",
  "connector",
  "thread",
  "filters",
  "servlet",
  "database"
 ],
 "scenes": [
  {
   "id": "request",
   "layout": "text",
   "text": "GET /shop/cart?id=42"
  },
  {
   "id": "nginx-processes",
   "layout": "ring",
   "parts": [
    {
     "id": "master",
     "component": "nginx",
     "label": "master process"
    },
    {
     "id": "worker-1",
     "component": "nginx",
     "label": "worker 1",
     "shape": "loop"
    },
    {
     "id": "worker-2",
     "component": "nginx",
     "label": "worker 2",
     "shape": "loop"
    },
    {
     "id": "worker-3",
     "component": "nginx",
     "label": "worker 3",
     "shape": "loop"
    },
    {
     "id": "worker-4",
     "component": "nginx",
     "label": "worker 4",
     "shape": "loop",
     "load": 0
    }
   ],
   "links": [
    {
     "from": "master",
     "to": "worker-1"
    },
    {
     "from": "master",
     "to": "worker-2"
    },
    {
     "from": "master",
     "to": "worker-3"
    },
    {
     "from": "master",
     "to": "worker-4"
    }
   ]
  },
  {
   "id": "nginx-config",
   "layout": "columns",
   "parts": [
    {
     "id": "site-shop",
     "component": "nginx",
     "label": "shop.example.com",
     "column": "server"
    },
    {
     "id": "site-api",
     "component": "nginx",
     "label": "api.example.com",
     "column": "server"
    },
    {
     "id": "site-default",
     "component": "nginx",
     "label": "default_server",
     "column": "server"
    },
    {
     "id": "loc-health",
     "component": "config",
     "label": "= /health",
     "column": "location"
    },
    {
     "id": "loc-static",
     "component": "config",
     "label": "^~ /static/",
     "column": "location"
    },
    {
     "id": "loc-regex",
     "component": "config",
     "label": "~* \\.(png|css|js)$",
     "column": "location"
    },
    {
     "id": "loc-root",
     "component": "config",
     "label": "/",
     "column": "location"
    },
    {
     "id": "res-file",
     "component": "disk",
     "label": "file from disk",
     "shape": "store",
     "column": "result"
    },
    {
     "id": "res-proxy",
     "component": "thread",
     "label": "proxy_pass",
     "column": "result"
    }
   ],
   "links": [
    {
     "from": "site-shop",
     "to": "loc-static"
    },
    {
     "from": "loc-static",
     "to": "res-file"
    },
    {
     "from": "loc-root",
     "to": "res-proxy"
    }
   ]
  },
  {
   "id": "phases",
   "layout": "lanes",
   "caption": "simplified: nginx has eleven phases",
   "parts": [
    {
     "id": "ph-read",
     "component": "nginx",
     "label": "read"
    },
    {
     "id": "ph-rewrite",
     "component": "nginx",
     "label": "rewrite"
    },
    {
     "id": "ph-limits",
     "component": "nginx",
     "label": "limits"
    },
    {
     "id": "ph-access",
     "component": "nginx",
     "label": "access"
    },
    {
     "id": "ph-content",
     "component": "thread",
     "label": "content"
    },
    {
     "id": "ph-log",
     "component": "nginx",
     "label": "log"
    }
   ],
   "links": [
    {
     "from": "ph-read",
     "to": "ph-rewrite"
    },
    {
     "from": "ph-rewrite",
     "to": "ph-limits"
    },
    {
     "from": "ph-limits",
     "to": "ph-access"
    },
    {
     "from": "ph-access",
     "to": "ph-content"
    },
    {
     "from": "ph-content",
     "to": "ph-log"
    }
   ]
  },
  {
   "id": "tomcat",
   "layout": "lanes",
   "parts": [
    {
     "id": "jvm",
     "component": "jvm",
     "label": "the JVM · one process"
    },
    {
     "id": "connector",
     "component": "connector",
     "label": "Connector :8080",
     "in": "jvm",
     "flow": "down"
    },
    {
     "id": "acceptor",
     "component": "connector",
     "label": "acceptor",
     "in": "connector"
    },
    {
     "id": "poller",
     "component": "connector",
     "label": "poller",
     "in": "connector"
    },
    {
     "id": "threads",
     "component": "thread",
     "label": "worker threads",
     "shape": "pool",
     "count": 20,
     "busy": 4,
     "in": "connector"
    },
    {
     "id": "engine",
     "component": "engine",
     "label": "Engine › Host",
     "in": "jvm"
    },
    {
     "id": "context",
     "component": "context",
     "label": "Context /shop",
     "in": "engine",
     "flow": "right"
    },
    {
     "id": "filters",
     "component": "filters",
     "label": "filters",
     "shape": "bars",
     "in": "context"
    },
    {
     "id": "servlet",
     "component": "servlet",
     "label": "CartServlet · your code",
     "in": "context"
    },
    {
     "id": "database",
     "component": "database",
     "label": "database",
     "shape": "store"
    }
   ],
   "links": [
    {
     "from": "connector",
     "to": "engine"
    },
    {
     "from": "servlet",
     "to": "database"
    }
   ]
  },
  {
   "id": "duel",
   "layout": "columns",
   "parts": [
    {
     "id": "loop",
     "component": "nginx",
     "label": "event loop",
     "shape": "loop",
     "column": "nginx · one worker"
    },
    {
     "id": "pool",
     "component": "thread",
     "label": "30 threads shown",
     "shape": "pool",
     "count": 30,
     "busy": 6,
     "column": "Tomcat · worker threads"
    }
   ]
  },
  {
   "id": "dust",
   "layout": "cloud"
  },
  {
   "id": "together",
   "layout": "lanes",
   "parts": [
    {
     "id": "client",
     "component": "client",
     "label": "client"
    },
    {
     "id": "edge",
     "component": "nginx",
     "label": "",
     "flow": "down"
    },
    {
     "id": "front",
     "component": "nginx",
     "label": "nginx",
     "in": "edge"
    },
    {
     "id": "disk",
     "component": "disk",
     "label": "files on disk",
     "shape": "store",
     "in": "edge"
    },
    {
     "id": "apps",
     "component": "thread",
     "label": "",
     "flow": "down"
    },
    {
     "id": "tomcat-1",
     "component": "thread",
     "label": "Tomcat 1",
     "in": "apps"
    },
    {
     "id": "tomcat-2",
     "component": "thread",
     "label": "Tomcat 2",
     "in": "apps"
    },
    {
     "id": "db",
     "component": "database",
     "label": "database",
     "shape": "store"
    }
   ],
   "links": [
    {
     "from": "client",
     "to": "front"
    },
    {
     "from": "front",
     "to": "disk"
    },
    {
     "from": "front",
     "to": "tomcat-1"
    },
    {
     "from": "front",
     "to": "tomcat-2"
    },
    {
     "from": "tomcat-1",
     "to": "db"
    },
    {
     "from": "tomcat-2",
     "to": "db"
    }
   ]
  },
  {
   "id": "chain",
   "layout": "stack",
   "parts": [
    {
     "id": "c-client",
     "component": "client",
     "label": "client"
    },
    {
     "id": "c-nginx",
     "component": "nginx",
     "label": "nginx · TLS, balancing"
    },
    {
     "id": "c-pool",
     "component": "thread",
     "label": "upstream shop",
     "flow": "right"
    },
    {
     "id": "c-t1",
     "component": "thread",
     "label": "10.0.0.11",
     "in": "c-pool"
    },
    {
     "id": "c-t2",
     "component": "thread",
     "label": "10.0.0.12",
     "in": "c-pool"
    }
   ],
   "links": [
    {
     "from": "c-client",
     "to": "c-nginx"
    },
    {
     "from": "c-nginx",
     "to": "c-pool"
    }
   ]
  },
  {
   "id": "where",
   "layout": "columns",
   "parts": [
    {
     "id": "w-loop",
     "component": "nginx",
     "label": "event loops",
     "column": "nginx"
    },
    {
     "id": "w-conf",
     "component": "config",
     "label": "nginx.conf",
     "column": "nginx"
    },
    {
     "id": "w-disk",
     "component": "disk",
     "label": "static files",
     "shape": "store",
     "column": "nginx"
    },
    {
     "id": "w-conn",
     "component": "connector",
     "label": "connector",
     "column": "Tomcat"
    },
    {
     "id": "w-threads",
     "component": "thread",
     "label": "worker threads",
     "column": "Tomcat"
    },
    {
     "id": "w-filters",
     "component": "filters",
     "label": "filters",
     "column": "Tomcat"
    },
    {
     "id": "w-servlet",
     "component": "servlet",
     "label": "your servlet",
     "column": "Tomcat"
    },
    {
     "id": "w-db",
     "component": "database",
     "label": "database",
     "shape": "store",
     "column": "behind both"
    }
   ],
   "links": [
    {
     "from": "w-loop",
     "to": "w-conn"
    },
    {
     "from": "w-servlet",
     "to": "w-db"
    }
   ]
  },
  {
   "id": "ok",
   "layout": "text",
   "text": "200 OK"
  }
 ],
 "panels": [
  {
   "id": "nginx-conf",
   "title": "nginx.conf",
   "simplified": true,
   "lines": [
    "worker_processes auto;          # one per CPU core",
    "events { worker_connections 1024; }",
    "http {",
    "  server {",
    "    listen 443 ssl;",
    "    server_name shop.example.com;",
    "    location /static/ { root /var/www/shop; }",
    "    location /        { proxy_pass http://127.0.0.1:8080; }",
    "  }",
    "}"
   ]
  },
  {
   "id": "which-location",
   "title": "which location wins",
   "lines": [
    "location = /health            # 1  exact match: stop",
    "location ^~ /static/          # 2  longest prefix; ^~ means stop here",
    "location ~* \\.(png|css|js)$   # 3  else the first regex, in file order",
    "location /                    # 4  else the longest prefix"
   ]
  },
  {
   "id": "difference",
   "title": "the difference",
   "wide": true,
   "lines": [
    "                 nginx                            Tomcat",
    "model            a few processes, event loops     one JVM, a pool of threads",
    "a connection     a few KB inside a loop           a thread, while it works",
    "good at          many connections, moving bytes   running your code, waiting on I/O",
    "runs             C modules, config directives     your Java: filters, servlets",
    "configured in    nginx.conf                       server.xml, web.xml, your WAR",
    "must never       block the loop                   run out of threads"
   ]
  },
  {
   "id": "in-front",
   "title": "nginx in front of Tomcat",
   "simplified": true,
   "lines": [
    "upstream shop { server 10.0.0.11:8080; server 10.0.0.12:8080; }",
    "server {",
    "  listen 443 ssl;",
    "  server_name shop.example.com;",
    "  location /static/ { root /var/www/shop; }",
    "  location / {",
    "    proxy_pass http://shop;",
    "    proxy_set_header Host              $host;",
    "    proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;",
    "    proxy_set_header X-Forwarded-Proto $scheme;",
    "  }",
    "}",
    "# and on the Tomcat side, in conf/server.xml:",
    "<Valve className=\"org.apache.catalina.valves.RemoteIpValve\" />"
   ]
  }
 ],
 "chapters": [
  {
   "id": "a-request",
   "title": "A request",
   "shots": [
    {
     "scene": "request",
     "mood": "night",
     "cue": "boom",
     "lines": [
      {
       "text": "One HTTP request. Two servers that will treat it very differently.",
       "seconds": 4.5,
       "crumb": "client"
      }
     ]
    }
   ]
  },
  {
   "id": "nginx-loops",
   "title": "nginx: processes and loops",
   "shots": [
    {
     "scene": "nginx-processes",
     "mood": "forest",
     "lines": [
      {
       "text": "Start with nginx. It is a small master process and a handful of workers.",
       "crumb": "nginx",
       "say": "Start with engine X. It is a small master process and a handful of workers."
      },
      {
       "text": "The master reads the config, opens the ports, and starts the workers. It never touches a request.",
       "light": [
        "master"
       ]
      },
      {
       "text": "Each worker is a single thread running one loop: wait for events, handle them, wait again.",
       "light": [
        "worker-1",
        "worker-2",
        "worker-3",
        "worker-4"
       ]
      },
      {
       "text": "A connection is not a thread here. It is a small record the loop returns to when bytes arrive.",
       "light": [
        "worker-1"
       ]
      }
     ]
    },
    {
     "scene": "nginx-processes",
     "set": {
      "worker-1": {
       "load": 2
      },
      "worker-2": {
       "load": 2
      },
      "worker-3": {
       "load": 2
      },
      "worker-4": {
       "load": 2
      }
     },
     "lines": [
      {
       "text": "So one worker can hold thousands of connections, most of them idle at any instant.",
       "light": [
        "worker-1"
       ]
      },
      {
       "text": "The rule that makes it work: nothing inside the loop is allowed to wait."
      }
     ]
    }
   ]
  },
  {
   "id": "nginx-config",
   "title": "nginx: the config",
   "shots": [
    {
     "scene": "nginx-config",
     "panel": "nginx-conf",
     "lines": [
      {
       "text": "Everything nginx does is declared in one file, nginx.conf, as nested blocks.",
       "crumb": "nginx",
       "say": "Everything engine X does is declared in one file, engine X dot conf, as nested blocks."
      },
      {
       "text": "The top sets how many workers to run, and how many connections each may hold.",
       "code": [
        1,
        2
       ]
      },
      {
       "text": "A server block is one site. nginx picks it by the port and the Host header.",
       "code": [
        4,
        5,
        6
       ],
       "light": [
        "site-shop"
       ],
       "say": "A server block is one site. engine X picks it by the port and the Host header."
      },
      {
       "text": "Inside it, location blocks match the URL path and say what to do with it.",
       "code": [
        7,
        8
       ],
       "light": [
        "loc-static",
        "loc-root"
       ]
      }
     ]
    },
    {
     "scene": "nginx-config",
     "panel": "which-location",
     "lines": [
      {
       "text": "Matching has an order. An exact match wins outright.",
       "code": [
        1
       ],
       "light": [
        "loc-health"
       ]
      },
      {
       "text": "Otherwise the longest prefix is remembered, and regular expressions are tried in file order.",
       "code": [
        2,
        3
       ],
       "light": [
        "loc-static",
        "loc-regex"
       ]
      },
      {
       "text": "The first regex that matches wins. If none do, the remembered prefix is used.",
       "code": [
        3,
        4
       ],
       "light": [
        "loc-regex",
        "loc-root"
       ]
      },
      {
       "text": "The chosen location ends one of two ways: serve a file, or pass the request on.",
       "light": [
        "res-file",
        "res-proxy"
       ]
      }
     ]
    }
   ]
  },
  {
   "id": "nginx-phases",
   "title": "nginx: the phases",
   "shots": [
    {
     "scene": "phases",
     "lines": [
      {
       "text": "On the way, every request walks the same fixed phases.",
       "crumb": "nginx",
       "packet": {
        "via": [
         "ph-read",
         "ph-rewrite"
        ]
       }
      },
      {
       "text": "Rewrites first. Then limits: how fast, how many. Then access: who is allowed.",
       "light": [
        "ph-rewrite",
        "ph-limits",
        "ph-access"
       ],
       "packet": {
        "via": [
         "ph-rewrite",
         "ph-limits",
         "ph-access"
        ]
       }
      },
      {
       "text": "Then content: a file straight from disk, or a response proxied from another server.",
       "light": [
        "ph-content"
       ],
       "packet": {
        "via": [
         "ph-access",
         "ph-content"
        ]
       }
      },
      {
       "text": "Then one line in the access log. No application code ran at any point.",
       "light": [
        "ph-log"
       ],
       "packet": {
        "via": [
         "ph-content",
         "ph-log"
        ]
       }
      }
     ]
    }
   ]
  },
  {
   "id": "tomcat-threads",
   "title": "Tomcat: threads",
   "shots": [
    {
     "scene": "tomcat",
     "mood": "ember",
     "lines": [
      {
       "text": "Now Tomcat. One process, the JVM, and inside it a pool of threads.",
       "light": [
        "jvm",
        "threads"
       ],
       "crumb": "connector"
      },
      {
       "text": "An acceptor takes new connections. A poller watches the idle ones without spending a thread.",
       "light": [
        "acceptor",
        "poller"
       ],
       "packet": {
        "via": [
         "acceptor",
         "poller"
        ]
       }
      },
      {
       "text": "When a request is ready, it is handed to a worker thread. By default there are up to 200.",
       "light": [
        "threads"
       ],
       "packet": {
        "via": [
         "poller",
         "threads"
        ]
       }
      },
      {
       "text": "That thread carries the request through the Engine, the Host, your Context, your filters.",
       "light": [
        "engine",
        "context",
        "filters"
       ],
       "crumb": "filters",
       "packet": {
        "via": [
         "threads",
         "filters"
        ]
       }
      },
      {
       "text": "Then it runs your servlet. Your code. This is the part nginx does not do.",
       "light": [
        "servlet"
       ],
       "packet": {
        "via": [
         "filters",
         "servlet"
        ]
       },
       "say": "Then it runs your servlet. Your code. This is the part engine X does not do."
      },
      {
       "text": "If your code waits on a database, the thread waits with it. Here, that is allowed.",
       "light": [
        "database"
       ],
       "packet": {
        "via": [
         "servlet",
         "database"
        ]
       }
      }
     ]
    },
    {
     "scene": "tomcat",
     "focus": "connector",
     "lines": [
      {
       "text": "Only when the response is written does the thread go back to the pool.",
       "light": [
        "threads"
       ],
       "packet": {
        "via": [
         "database",
         "servlet",
         "threads"
        ]
       }
      }
     ]
    }
   ]
  },
  {
   "id": "side-by-side",
   "title": "Side by side",
   "shots": [
    {
     "scene": "duel",
     "mood": "ocean",
     "lines": [
      {
       "text": "Put them side by side. On the left, one nginx worker. On the right, Tomcat's thread pool.",
       "say": "Put them side by side. On the left, one engine X worker. On the right, Tomcat's thread pool."
      },
      {
       "text": "Under ordinary load both are fine. The difference shows at the edges."
      }
     ]
    },
    {
     "scene": "duel",
     "set": {
      "loop": {
       "load": 3
      },
      "pool": {
       "busy": 30,
       "alert": true
      }
     },
     "lines": [
      {
       "text": "Edge one: thousands of slow or idle clients, each trickling bytes."
      },
      {
       "text": "nginx barely notices. Each one is a few kilobytes waiting in the loop.",
       "light": [
        "loop"
       ],
       "crumb": "nginx",
       "say": "engine X barely notices. Each one is a few kilobytes waiting in the loop."
      },
      {
       "text": "Tomcat can park idle connections too. But every request in progress still holds a thread.",
       "light": [
        "pool"
       ]
      },
      {
       "text": "When the threads run out, new requests queue. Then they time out.",
       "light": [
        "pool"
       ]
      }
     ]
    },
    {
     "scene": "duel",
     "cue": "bell",
     "set": {
      "loop": {
       "alert": true
      },
      "pool": {
       "busy": 6,
       "dim": true
      }
     },
     "lines": [
      {
       "text": "Edge two: work that waits. Say, a two-hundred-millisecond database query."
      },
      {
       "text": "In Tomcat, one thread sleeps on it. Every other request carries on.",
       "light": [
        "pool"
       ]
      },
      {
       "text": "Inside an nginx worker, that wait would freeze the loop, and every connection on it.",
       "light": [
        "loop"
       ],
       "packet": {
        "via": [
         "pool",
         "loop"
        ],
        "kind": "bad"
       },
       "say": "Inside an engine X worker, that wait would freeze the loop, and every connection on it."
      },
      {
       "text": "Which is why nginx never does that work itself. It hands it to someone who can wait.",
       "say": "Which is why engine X never does that work itself. It hands it to someone who can wait."
      }
     ]
    }
   ]
  },
  {
   "id": "the-difference",
   "title": "The difference",
   "shots": [
    {
     "scene": "dust",
     "panel": "difference",
     "mood": "slate",
     "lines": [
      {
       "text": "So: nginx is built to hold connections and move bytes.",
       "code": [
        2,
        3
       ],
       "say": "So: engine X is built to hold connections and move bytes."
      },
      {
       "text": "Tomcat is built to run your code, and to wait on its behalf.",
       "code": [
        4,
        5
       ]
      },
      {
       "text": "One must never block its loop. The other must never run out of threads. Opposite weaknesses.",
       "code": [
        7
       ]
      }
     ]
    }
   ]
  },
  {
   "id": "together",
   "title": "Together",
   "shots": [
    {
     "scene": "together",
     "mood": "forest",
     "lines": [
      {
       "text": "Which is why they are so often deployed together, with nginx in front.",
       "light": [
        "front"
       ],
       "crumb": "nginx",
       "say": "Which is why they are so often deployed together, with engine X in front."
      },
      {
       "text": "A request for a static file never reaches Tomcat. nginx answers it from disk.",
       "light": [
        "disk"
       ],
       "packet": {
        "via": [
         "client",
         "front",
         "disk",
         "front",
         "client"
        ]
       },
       "say": "A request for a static file never reaches Tomcat. engine X answers it from disk."
      },
      {
       "text": "A request for a page is passed back. Tomcat runs the code and asks the database.",
       "light": [
        "tomcat-1",
        "tomcat-2"
       ],
       "crumb": "servlet",
       "packet": {
        "via": [
         "client",
         "front",
         "tomcat-1",
         "db",
         "tomcat-1"
        ]
       }
      },
      {
       "text": "nginx also absorbs the slow client. It buffers the response and frees Tomcat's thread early.",
       "light": [
        "front"
       ],
       "packet": {
        "via": [
         "tomcat-1",
         "front",
         "client"
        ]
       },
       "say": "engine X also absorbs the slow client. It buffers the response and frees Tomcat's thread early."
      }
     ]
    },
    {
     "scene": "chain",
     "panel": "in-front",
     "lines": [
      {
       "text": "In nginx.conf, this is an upstream of Tomcats and one proxy_pass line.",
       "code": [
        1,
        7
       ],
       "light": [
        "c-pool"
       ],
       "say": "In engine X dot conf, this is an upstream of Tomcats and one proxy pass line."
      },
      {
       "text": "nginx terminates TLS and spreads requests across the pool, round-robin by default.",
       "code": [
        1,
        3
       ],
       "light": [
        "c-nginx"
       ],
       "say": "engine X terminates TLS and spreads requests across the pool, round-robin by default."
      },
      {
       "text": "One catch: Tomcat now sees every request arriving from nginx. The real client is in a header.",
       "code": [
        8,
        9,
        10
       ],
       "light": [
        "c-t1",
        "c-t2"
       ],
       "say": "One catch: Tomcat now sees every request arriving from engine X. The real client is in a header."
      },
      {
       "text": "Tomcat's RemoteIpValve reads those headers and restores the original address.",
       "code": [
        14
       ],
       "light": [
        "c-client"
       ],
       "say": "Tomcat's Remote I P Valve reads those headers and restores the original address."
      }
     ]
    }
   ]
  },
  {
   "id": "where-things-sit",
   "title": "Where each thing sits",
   "shots": [
    {
     "scene": "where",
     "mood": "violet",
     "lines": [
      {
       "text": "nginx: many connections, a little work for each.",
       "light": [
        "w-loop",
        "w-conf",
        "w-disk"
       ],
       "crumb": "nginx",
       "say": "engine X: many connections, a little work for each."
      },
      {
       "text": "Tomcat: fewer requests, real work for each.",
       "light": [
        "w-conn",
        "w-threads",
        "w-filters",
        "w-servlet"
       ],
       "crumb": "servlet"
      }
     ]
    },
    {
     "scene": "ok",
     "cue": "chord",
     "lines": [
      {
       "text": "Same request. Two very different afternoons.",
       "seconds": 4
      }
     ]
    }
   ]
  }
 ],
 "closing": {
  "lines": [
   "nginx holds the connection.",
   "Tomcat does the work."
  ],
  "note": "rendered live in your browser · no event loops were blocked"
 }
}
```
