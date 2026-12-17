FROM golang:1.26-alpine@sha256:d34389256c71ba781b9caf896befc399bc5327885fe91de8d3edf449a6c04b2c AS build
# musl linker needed for external linking: Go's internal-link PIE is a
# dynamic executable that needs a dynamic loader, which the scratch runtime
# image cannot provide. External linking with -static-pie produces a fully
# static position-independent executable instead.
RUN apk add --no-cache build-base
WORKDIR /src
COPY go.mod *.go *.html ./
# Hardened build:
#   CGO_ENABLED=1            required for external linking; the netgo/osusergo
#                            tags keep the pure-Go resolver/user lookups, so no
#                            C code is compiled into the binary
#   -buildmode=pie            position-independent executable (ET_DYN, full ASLR)
#   -linkmode external        use the musl linker for the final link
#   -extldflags=-static-pie   static PIE: no interpreter, runs on scratch
#   -trimpath                 no build-machine paths embedded in the binary
#   -buildid=                 no Go build ID stamped into the binary
#   -buildvcs=false           no VCS revision stamped
#   -s -w                     symbol table and DWARF stripped
ENV CGO_ENABLED=1
RUN go test ./... && \
    go build -trimpath -buildmode=pie -buildvcs=false -tags netgo,osusergo \
      -ldflags="-linkmode external -extldflags=-static-pie -s -w -buildid=" \
      -o /decoy .

FROM scratch
COPY --from=build /decoy /decoy
USER 65532:65532
EXPOSE 8080
ENTRYPOINT ["/decoy"]
