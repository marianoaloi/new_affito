data "oci_identity_availability_domains" "ads" {
  compartment_id = var.tenancy_ocid
}

# Latest Ubuntu 24.04 platform image (non-minimal) compatible with the shape.
data "oci_core_images" "ubuntu" {
  compartment_id           = var.tenancy_ocid
  operating_system         = "Canonical Ubuntu"
  operating_system_version = "24.04"
  shape                    = var.instance_shape
  state                    = "AVAILABLE"
  sort_by                  = "TIMECREATED"
  sort_order               = "DESC"

  filter {
    name   = "display_name"
    values = ["^Canonical-Ubuntu-24\\.04-(aarch64-)?[0-9]{4}\\."]
    regex  = true
  }
}

locals {
  is_flex_shape = endswith(var.instance_shape, ".Flex")
  image_id      = try(data.oci_core_images.ubuntu.images[0].id, null)

  cloud_init = templatefile("${path.module}/cloud-init.yaml.tftpl", {
    api_port            = var.api_port
    node_major          = var.node_major
    firebase_project_id = var.firebase_project_id
    server_name         = var.domain_name != "" ? var.domain_name : "_"
  })
}

resource "oci_core_instance" "app" {
  compartment_id      = local.compartment_id
  availability_domain = data.oci_identity_availability_domains.ads.availability_domains[var.availability_domain_index].name
  display_name        = "${var.environment_name}-vm"
  shape               = var.instance_shape
  freeform_tags       = local.tags

  dynamic "shape_config" {
    for_each = local.is_flex_shape ? [1] : []
    content {
      ocpus         = var.instance_ocpus
      memory_in_gbs = var.instance_memory_gbs
    }
  }

  source_details {
    source_type             = "image"
    source_id               = local.image_id
    boot_volume_size_in_gbs = var.boot_volume_size_gbs
  }

  create_vnic_details {
    subnet_id        = oci_core_subnet.public.id
    assign_public_ip = true
    hostname_label   = "app"
    display_name     = "${var.environment_name}-vnic"
  }

  metadata = {
    ssh_authorized_keys = trimspace(var.ssh_public_key)
    user_data           = base64encode(replace(local.cloud_init, "\r\n", "\n"))
  }

  lifecycle {
    precondition {
      condition     = local.image_id != null
      error_message = "No Ubuntu 24.04 image found for shape ${var.instance_shape} in ${var.region}."
    }
    # Don't rebuild the server when Canonical publishes a new image or cloud-init changes.
    ignore_changes = [source_details[0].source_id, metadata["user_data"]]
  }
}
