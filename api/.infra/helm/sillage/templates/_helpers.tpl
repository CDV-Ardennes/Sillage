{{- define "sillage.labels" -}}
app.kubernetes.io/name: sillage
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/version: {{ .Values.image.tag | quote }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
helm.sh/chart: {{ printf "%s-%s" .Chart.Name .Chart.Version }}
{{- end }}

{{- define "sillage.selectorLabels" -}}
app.kubernetes.io/name: sillage
app.kubernetes.io/component: {{ . }}
{{- end }}

{{/* Fully qualified: the container runtime of OKE rejects short names. The package is public: no pull secret. */}}
{{- define "sillage.image" -}}
ghcr.io/cdv-ardennes/sillage:{{ required "image.tag is required (sha-<commit>)" .Values.image.tag }}
{{- end }}

{{/*
The PostgreSQL of the database and of its backup, which must have the same major version. The versions of PostgreSQL and
PostGIS are those of dev (compose.yaml).
*/}}
{{- define "sillage.postgresImage" -}}
ghcr.io/cloudnative-pg/postgis:18-3.7-standard-trixie
{{- end }}

{{/*
The environment of every container that runs the app. CloudNativePG writes the credentials of the owner in the Secret
sillage-db-app. Its "uri" is URL-encoded and has no query string. Kubernetes expands $(CNPG_APP_URI) only from a
variable declared earlier in the same list: keep the order.
*/}}
{{- define "sillage.env" -}}
- name: CNPG_APP_URI
  valueFrom:
    secretKeyRef:
      name: sillage-db-app
      key: uri
- name: DATABASE_URL
  value: "$(CNPG_APP_URI)?serverVersion=18&charset=utf8"
{{- end }}

{{- define "sillage.envFrom" -}}
envFrom:
  - configMapRef:
      name: sillage-config
  - secretRef:
      name: sillage
{{- end }}

{{/* The image gives www-data the uid 1000 (EXTERNAL_USER_ID of the Dockerfile). */}}
{{- define "sillage.podSecurityContext" -}}
securityContext:
  runAsNonRoot: true
  runAsUser: 1000
  runAsGroup: 1000
  fsGroup: 1000
{{- end }}
