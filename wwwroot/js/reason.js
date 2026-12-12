
$(document).on('click', '.reason-btn', function () {

    const reason =
        $(this).data('reason') || 'No reason available';

    const rejectedBy =
        $(this).data('rejectedby') || 'Unknown';

    const rejectedOn =
        $(this).data('rejectedon') || 'Unknown';


    // Populate reviewer information
    $('#rejectedBy').text(rejectedBy);


    // Populate rejection reason
    $('#reasonModalBody').text(reason);


    // Populate rejection date
    $('#rejectedOn').text(rejectedOn);


    // Display modal
    $('#reasonModal').modal('show');

});
