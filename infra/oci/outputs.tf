output "compartment_id" {
  value = local.compartment_id
}

output "instance_id" {
  value = oci_core_instance.app.id
}

output "image_name" {
  value = try(data.oci_core_images.ubuntu.images[0].display_name, null)
}

output "public_ip" {
  value = oci_core_instance.app.public_ip
}

output "ssh_command" {
  value = "ssh ubuntu@${oci_core_instance.app.public_ip}"
}

output "app_url" {
  value = var.domain_name != "" ? "http://${var.domain_name}" : "http://${oci_core_instance.app.public_ip}"
}
