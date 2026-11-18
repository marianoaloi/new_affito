terraform {
  required_version = ">= 1.5.0"

  required_providers {
    oci = {
      source  = "oracle/oci"
      version = ">= 6.0.0"
    }
    time = {
      source  = "hashicorp/time"
      version = ">= 0.9.0"
    }
  }
}

# Auth comes from ~/.oci/config (created by `oci setup bootstrap`).
# Leave config_file_profile null to use the DEFAULT profile, or when running
# in OCI Resource Manager (which injects auth itself).
provider "oci" {
  region              = var.region
  config_file_profile = var.config_file_profile
}
