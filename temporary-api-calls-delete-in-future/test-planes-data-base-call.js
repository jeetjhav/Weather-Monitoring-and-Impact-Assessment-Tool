const planes_URL = 'https://3scg77u180.execute-api.us-east-2.amazonaws.com/dev/getCurrentPlanes';


fetch(planes_URL)
  .then(response => { //response returned by Lambda
    if (!response.ok) { //check https status
        throw new Error('Network response was not ok');
    }
    return response.json(); // convert response to json
  })
  .then(data => console.log(data)) 
  .catch(error => console.error('Error:', error));