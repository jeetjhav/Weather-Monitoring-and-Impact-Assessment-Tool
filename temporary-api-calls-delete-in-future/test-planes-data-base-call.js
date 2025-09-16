const dynamoDB_planes_url = "https://7dha9sld02.execute-api.us-east-1.amazonaws.com/dev/planes";

fetch(dynamoDB_planes_url)
  .then(response => { //response returned by Lambda
    if (!response.ok) { //check https status
        throw new Error('Network response was not ok');
    }
    return response.json(); // convert response to json
  })
  .then(data => console.log(data)) 
  .catch(error => console.error('Error:', error));