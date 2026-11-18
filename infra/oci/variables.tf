variable "tenancy_ocid" {
  description = "OCID of the tenancy."
  type        = string
  validation {
    condition     = startswith(var.tenancy_ocid, "ocid1.tenancy.")
    error_message = "tenancy_ocid must start with ocid1.tenancy."
  }
}

variable "region" {
  description = "OCI region identifier. Use the tenancy HOME region: Always Free Ampere VMs only exist there."
  type        = string
}

variable "config_file_profile" {
  description = "Profile in ~/.oci/config. null = DEFAULT profile."
  type        = string
  default     = null
}

variable "parent_compartment_ocid" {
  description = "Compartment that will contain the new environment compartment. null = tenancy root."
  type        = string
  default     = null
}

variable "environment_name" {
  description = "Name of the compartment and prefix for every resource."
  type        = string
  default     = "affito-oci"
  validation {
    condition     = can(regex("^[a-z][a-z0-9-]{1,30}$", var.environment_name))
    error_message = "environment_name: lowercase letters, digits and dashes, 2-31 chars, starting with a letter."
  }
}

variable "ssh_public_key" {
  description = "Public key (single line) authorized for the 'ubuntu' user."
  type        = string
  validation {
    condition     = can(regex("^(ssh-ed25519|ssh-rsa|ecdsa-sha2-nistp[0-9]+) [A-Za-z0-9+/=]+", trimspace(var.ssh_public_key)))
    error_message = "ssh_public_key must be an OpenSSH public key line."
  }
}

variable "ssh_allowed_cidr" {
  description = "CIDR allowed to reach SSH (port 22), e.g. your public IP /32."
  type        = string
  validation {
    condition     = can(cidrhost(var.ssh_allowed_cidr, 0))
    error_message = "ssh_allowed_cidr must be a valid IPv4 CIDR, e.g. 203.0.113.10/32."
  }
}

variable "domain_name" {
  description = "Optional DNS name pointing at the VM (used by Nginx/certbot). Empty = serve on the public IP."
  type        = string
  default     = ""
  validation {
    condition     = var.domain_name == "" || can(regex("^([a-z0-9-]+\\.)+[a-z]{2,}$", var.domain_name))
    error_message = "domain_name must be empty or a lowercase hostname such as oci.example.com."
  }
}

variable "instance_shape" {
  description = "Compute shape. VM.Standard.A1.Flex (Ampere) is Always Free up to 4 OCPU / 24 GB in total."
  type        = string
  default     = "VM.Standard.A1.Flex"
}

variable "instance_ocpus" {
  description = "OCPUs for Flex shapes."
  type        = number
  default     = 1
  validation {
    condition     = var.instance_ocpus >= 1 && var.instance_ocpus <= 4
    error_message = "instance_ocpus must be between 1 and 4 to stay in Always Free."
  }
}

variable "instance_memory_gbs" {
  description = "Memory (GB) for Flex shapes."
  type        = number
  default     = 6
  validation {
    condition     = var.instance_memory_gbs >= 1 && var.instance_memory_gbs <= 24
    error_message = "instance_memory_gbs must be between 1 and 24 to stay in Always Free."
  }
}

variable "boot_volume_size_gbs" {
  description = "Boot volume size in GB (Always Free: 200 GB total block storage)."
  type        = number
  default     = 50
  validation {
    condition     = var.boot_volume_size_gbs >= 50 && var.boot_volume_size_gbs <= 200
    error_message = "boot_volume_size_gbs must be between 50 and 200."
  }
}

variable "availability_domain_index" {
  description = "Availability domain index. Try another one on 'Out of host capacity'."
  type        = number
  default     = 0
}

variable "vcn_cidr" {
  description = "VCN CIDR block."
  type        = string
  default     = "10.20.0.0/16"
}

variable "public_subnet_cidr" {
  description = "Public subnet CIDR block (inside vcn_cidr)."
  type        = string
  default     = "10.20.1.0/24"
}

variable "api_port" {
  description = "Local port the Express API listens on (behind Nginx)."
  type        = number
  default     = 8080
}

variable "node_major" {
  description = "Node.js major version installed on the VM."
  type        = number
  default     = 22
}

variable "firebase_project_id" {
  description = "Firebase project whose Auth ID tokens the API verifies."
  type        = string
  default     = "affitiudine"
}
