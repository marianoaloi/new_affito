locals {
  compartment_id = oci_identity_compartment.env.id
  tags = {
    project     = "new_affito"
    environment = var.environment_name
    managed_by  = "terraform"
  }
}

resource "oci_identity_compartment" "env" {
  compartment_id = coalesce(var.parent_compartment_ocid, var.tenancy_ocid)
  name           = var.environment_name
  description    = "new_affito environment (${var.environment_name})"
  enable_delete  = true
  freeform_tags  = local.tags
}

# A new compartment takes a little while to propagate before resources can be created in it.
resource "time_sleep" "compartment_propagation" {
  depends_on      = [oci_identity_compartment.env]
  create_duration = "60s"
}

resource "oci_core_vcn" "main" {
  depends_on     = [time_sleep.compartment_propagation]
  compartment_id = local.compartment_id
  display_name   = "${var.environment_name}-vcn"
  cidr_blocks    = [var.vcn_cidr]
  dns_label      = "affito"
  freeform_tags  = local.tags
}

resource "oci_core_internet_gateway" "main" {
  compartment_id = local.compartment_id
  vcn_id         = oci_core_vcn.main.id
  display_name   = "${var.environment_name}-igw"
  enabled        = true
  freeform_tags  = local.tags
}

resource "oci_core_route_table" "public" {
  compartment_id = local.compartment_id
  vcn_id         = oci_core_vcn.main.id
  display_name   = "${var.environment_name}-public-rt"
  freeform_tags  = local.tags

  route_rules {
    destination       = "0.0.0.0/0"
    destination_type  = "CIDR_BLOCK"
    network_entity_id = oci_core_internet_gateway.main.id
  }
}

resource "oci_core_security_list" "public" {
  compartment_id = local.compartment_id
  vcn_id         = oci_core_vcn.main.id
  display_name   = "${var.environment_name}-public-sl"
  freeform_tags  = local.tags

  egress_security_rules {
    destination = "0.0.0.0/0"
    protocol    = "all"
  }

  # SSH only from the admin CIDR
  ingress_security_rules {
    source   = var.ssh_allowed_cidr
    protocol = "6"
    tcp_options {
      min = 22
      max = 22
    }
  }

  # HTTP / HTTPS from anywhere
  dynamic "ingress_security_rules" {
    for_each = [80, 443]
    content {
      source   = "0.0.0.0/0"
      protocol = "6"
      tcp_options {
        min = ingress_security_rules.value
        max = ingress_security_rules.value
      }
    }
  }

  # Path MTU discovery
  ingress_security_rules {
    source   = "0.0.0.0/0"
    protocol = "1"
    icmp_options {
      type = 3
      code = 4
    }
  }

  ingress_security_rules {
    source   = var.vcn_cidr
    protocol = "1"
    icmp_options {
      type = 3
    }
  }
}

resource "oci_core_subnet" "public" {
  compartment_id             = local.compartment_id
  vcn_id                     = oci_core_vcn.main.id
  cidr_block                 = var.public_subnet_cidr
  display_name               = "${var.environment_name}-public-subnet"
  dns_label                  = "pub"
  route_table_id             = oci_core_route_table.public.id
  security_list_ids          = [oci_core_security_list.public.id]
  prohibit_public_ip_on_vnic = false
  freeform_tags              = local.tags
}
